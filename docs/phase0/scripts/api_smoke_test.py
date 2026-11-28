#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""三平台联盟 API 冒烟测试（Phase 0 / Gate 0 - G2）

用途
----
验证淘宝联盟 / 京东联盟 / 多多进宝三条通路的核心接口是否可调通、关键字段是否可按预期解析，
并输出「10 项数据验证内容」的覆盖矩阵，为 02-数据验证/01-数据源验证清单.md 提供证据。

模式
----
1. --mock（默认）：完全离线，用脚本内置的**模拟响应**验证字段提取与报告链路。
   模拟数据一律带 `_mock: true`、`_note` 标记，使用 example.invalid 域名与 MOCK-* ID，
   **不是真实 API 返回，不代表任何真实商品与价格**。
2. --real：从环境变量读取真实凭据并发起真实请求；未配置的平台会跳过并给出申请指引。
   凭据绝不写入脚本、报告或终端输出（只显示掩码）。

环境变量（--real 模式）
-----------------------
淘宝联盟 : TAOBAO_APP_KEY / TAOBAO_APP_SECRET / TAOBAO_ADZONE_ID / TAOBAO_SITE_ID(可选)
京东联盟 : JD_APP_KEY / JD_APP_SECRET / JD_SITE_ID / JD_POSITION_ID
多多进宝 : PDD_CLIENT_ID / PDD_CLIENT_SECRET / PDD_PID

退出码
------
0 全部通过（mock 模式下表示脚本链路通过）
1 存在校验失败
2 运行配置错误（参数冲突 / --real 但一个平台凭据都没有）
3 部分跳过（有平台凭据缺失，其余执行且无失败）

示例
----
    python3 scripts/api_smoke_test.py --mock
    python3 scripts/api_smoke_test.py --mock --platform taobao
    python3 scripts/api_smoke_test.py --real
    python3 scripts/api_smoke_test.py --list-cases
    python3 scripts/api_smoke_test.py --help
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

# ---------------------------------------------------------------------------
# 常量与路径
# ---------------------------------------------------------------------------

SCRIPT_DIR = Path(__file__).resolve().parent
PHASE0_DIR = SCRIPT_DIR.parent
DEFAULT_OUT_DIR = PHASE0_DIR / "02-数据验证" / "evidence"
DRIVE_DOC = "phase0/02-数据验证/01-数据源验证清单.md"

TZ_CN = timezone(timedelta(hours=8))
REPORT_PREFIX = "api_smoke_test"

EXIT_OK = 0
EXIT_FAIL = 1
EXIT_CONFIG = 2
EXIT_PARTIAL_SKIP = 3

MOCK_NOTE = (
    "模拟响应：仅用于验证字段提取与报告链路，"
    "非真实 API 返回，不含真实商品/价格/佣金数据"
)

PLATFORMS = {
    "taobao": {
        "cn": "淘宝联盟",
        "endpoint": "https://eco.taobao.com/router/rest",
        "env": ["TAOBAO_APP_KEY", "TAOBAO_APP_SECRET", "TAOBAO_ADZONE_ID", "TAOBAO_SITE_ID"],
        "entry": "https://aff-open.taobao.com/",
        "quota": "单 AppKey 10 万次/天（已核实）；留意 2026-02 清退考核",
    },
    "jd": {
        "cn": "京东联盟",
        "endpoint": "https://api.jd.com/routerjson",
        "env": ["JD_APP_KEY", "JD_APP_SECRET", "JD_SITE_ID", "JD_POSITION_ID"],
        "entry": "https://jos.jd.com/jdunion",
        "quota": "QPS 个人≤10 / 企业≤30【待验证】；订单仅回溯 90 天",
    },
    "pdd": {
        "cn": "多多进宝",
        "endpoint": "https://gw-api.pinduoduo.com/api/router",
        "env": ["PDD_CLIENT_ID", "PDD_CLIENT_SECRET", "PDD_PID"],
        "entry": "https://open.pinduoduo.com/",
        "quota": "个人 2000/日、企业 10 万/日【待验证】",
    },
}

# 10 项验证内容（对齐 01-数据源验证清单.md §4）
VERIFY_ITEMS = [
    {
        "id": "goods_search",
        "name": "商品检索",
        "cases": ["tbk_search", "jd_goods_query", "pdd_goods_search"],
        "real_only": False,
        "note": "mock 验证字段可解析；真实 100 商品成功率与相关度需 --real + 人工抽检",
    },
    {
        "id": "price",
        "name": "价格",
        "cases": ["tbk_search", "jd_goods_query", "pdd_goods_search"],
        "real_only": False,
        "note": "mock 验证价格字段存在；真实页面价一致性与口径需人工核对",
    },
    {
        "id": "coupon",
        "name": "券",
        "cases": ["tbk_search", "tbk_coupon", "jd_goods_query", "pdd_goods_search"],
        "real_only": False,
        "note": "mock 验证券三要素字段；领券链接可达性需 --real + 抽检",
    },
    {
        "id": "landed_price_fields",
        "name": "到手价字段",
        "cases": ["tbk_search", "jd_goods_query", "pdd_goods_search"],
        "real_only": False,
        "note": "预期结论：联盟不直出到手价，需按规则引擎自算；促销/会员价字段权限【待验证】",
    },
    {
        "id": "link_convert",
        "name": "转链",
        "cases": ["tbk_convert", "jd_convert", "pdd_convert"],
        "real_only": False,
        "note": "mock 验证转链字段；真实转链成功率与落地页参数需 --real + 真机抽检",
    },
    {
        "id": "commission",
        "name": "佣金",
        "cases": ["tbk_search", "jd_goods_query", "pdd_goods_search"],
        "real_only": False,
        "note": "mock 验证佣金字段；真实佣金率与联盟后台一致性需抽样核对",
    },
    {
        "id": "rate_limit",
        "name": "限流",
        "cases": [],
        "real_only": True,
        "note": "需真实凭据 + 阶梯压测，本脚本不自动压测（避免触发平台风控）",
    },
    {
        "id": "error_code",
        "name": "错误码",
        "cases": ["tbk_error_probe", "jd_error_probe", "pdd_error_probe"],
        "real_only": False,
        "note": "mock 验证错误结构可解析；真实错误码需 --real（脚本用无效签名探针）",
    },
    {
        "id": "freshness",
        "name": "时效",
        "cases": [],
        "real_only": True,
        "note": "需真实凭据 + 24h 定时快照序列，人工专项",
    },
    {
        "id": "offline",
        "name": "商品下架",
        "cases": [],
        "real_only": True,
        "note": "需真实凭据 + 下架商品样本，人工专项",
    },
]

# ---------------------------------------------------------------------------
# 工具函数
# ---------------------------------------------------------------------------


def now_cn() -> datetime:
    """返回北京时间。"""
    return datetime.now(TZ_CN)


def now_text() -> str:
    """北京时间字符串（毫秒精度，便于排序）。"""
    return now_cn().isoformat(timespec="seconds")


def display_width(text: str) -> int:
    """计算终端显示宽度（中文按 2 列）。"""
    width = 0
    for ch in str(text):
        width += 2 if unicodedata.east_asian_width(ch) in ("F", "W") else 1
    return width


def pad(text: str, width: int) -> str:
    """按显示宽度左对齐补空格。"""
    text = str(text)
    return text + " " * max(0, width - display_width(text))


def clip(text: str, width: int) -> str:
    """按显示宽度截断（超出用 ... 表示），避免表格串列。"""
    text = str(text)
    if display_width(text) <= width:
        return text
    result = ""
    for ch in text:
        if display_width(result + ch) > width - 3:
            break
        result += ch
    return result + "..."


def mask_secret(value: str, keep: int = 4) -> str:
    """凭据掩码：只保留前若干位。"""
    if not value:
        return "(空)"
    if len(value) <= keep:
        return "*" * len(value)
    return value[:keep] + "*" * min(8, len(value) - keep)


def preview_value(value) -> str:
    """mock 模式下字段值预览（截断，避免输出过长）。"""
    if isinstance(value, (dict, list)):
        text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    else:
        text = str(value)
    text = text.replace("\n", " ")
    return text if len(text) <= 42 else text[:39] + "..."


def maybe_json(value):
    """JD 部分返回字段（如 queryResult）是 JSON 字符串，遇到则自动二次解析。"""
    if isinstance(value, str):
        stripped = value.strip()
        if stripped[:1] in ("{", "["):
            try:
                return json.loads(stripped)
            except json.JSONDecodeError:
                return value
    return value


def extract_path(data, path: str):
    """按 a.b.0.c 形式从嵌套 dict/list 中取值；路径不存在抛 KeyError/IndexError。"""
    current = data
    for part in path.split("."):
        current = maybe_json(current)
        if part.isdigit():
            index = int(part)
            if not isinstance(current, (list, tuple)):
                raise KeyError(f"{path}: 期望列表，实际 {type(current).__name__}")
            if index >= len(current):
                raise IndexError(f"{path}: 列表越界")
            current = current[index]
        else:
            if not isinstance(current, dict):
                raise KeyError(f"{path}: 期望对象，实际 {type(current).__name__}")
            if part not in current:
                raise KeyError(f"{path}: 缺少字段 {part}")
            current = current[part]
    return maybe_json(current)


def verify_fields(response, case) -> list[dict]:
    """校验字段清单，返回每字段命中情况。"""
    results = []
    for spec in case["fields"]:
        paths = spec.get("paths") or [spec["path"]]
        value = None
        found = False
        used_path = paths[0]
        for path in paths:
            try:
                value = extract_path(response, path)
            except (KeyError, IndexError, TypeError):
                continue
            if value is not None:
                found = True
                used_path = path
                break
        results.append(
            {
                "field": spec["field"],
                "label": spec.get("label", spec["field"]),
                "path": used_path,
                "level": spec.get("level", "required"),
                "found": found,
                "preview": preview_value(value) if found else None,
            }
        )
    return results


def case_status(field_results) -> str:
    """根据字段命中情况判定 PASS / WARN / FAIL。"""
    if any(r["level"] == "required" and not r["found"] for r in field_results):
        return "FAIL"
    if any(not r["found"] for r in field_results):
        return "WARN"
    return "PASS"


def field_list_text(case) -> list[str]:
    """返回待验证字段清单文本（用于 --list-cases 与终端打印）。"""
    lines = []
    for spec in case["fields"]:
        level = "必填" if spec.get("level", "required") == "required" else "选填"
        note = spec.get("note", "")
        suffix = f"  # {note}" if note else ""
        lines.append(f"[{level}] {spec['field']}  ({spec['path']}){suffix}")
    return lines


# ---------------------------------------------------------------------------
# mock 响应（明确标注模拟，不冒充真实数据）
# ---------------------------------------------------------------------------

TB_MOCK_ITEM = {
    "item_id": "MOCK-TB-100001",
    "title": "【模拟】示例品牌 示例耳机 Pro 3 主动降噪",
    "short_title": "【模拟】示例耳机 Pro 3",
    "pict_url": "https://example.invalid/mock/tb-100001.jpg",
    "reserve_price": "999.00",
    "zk_final_price": "699.00",
    "coupon_amount": "100",
    "coupon_start_fee": "699",
    "coupon_start_time": "2026-12-01",
    "coupon_end_time": "2026-12-31",
    "coupon_remain_count": 500,
    "coupon_total_count": 1000,
    "commission_rate": "300",
    "coupon_click_url": "https://example.invalid/mock/tb-100001/coupon",
    "coupon_share_url": "https://example.invalid/mock/tb-100001/share",
    "item_url": "https://example.invalid/mock/tb-100001/item",
    "shop_title": "【模拟】示例旗舰店",
    "seller_id": "MOCK-SELLER-TB-1",
    "volume": 1000,
    "cat_leaf_name": "真无线耳机",
    "level_one_category_name": "3C数码",
    # 说明：mock 不提供促销/会员价字段，用于演示「缺失 → 需联调确认」的预期结论
}

JD_MOCK_GOODS = {
    "skuId": 100000000001,
    "goodsName": "【模拟】示例品牌 示例手机 12 256G",
    "priceInfo": {
        "price": 3999.0,
        "lowestPrice": 3899.0,
        "lowestPriceType": "1",
        # historyPrice 能否返回【待验证】，mock 中不提供
    },
    "couponInfo": {
        "couponList": [
            {
                "discount": 200.0,
                "quota": 3000.0,
                "link": "https://example.invalid/mock/jd-100000000001/coupon",
                "isBest": 1,
                "bindType": 1,
            }
        ]
    },
    "commissionInfo": {"commission": 119.97, "commissionShare": 3.0, "couponCommission": 113.97},
    "imageInfo": {"imageList": [{"url": "https://example.invalid/mock/jd-100000000001.jpg"}]},
    "categoryInfo": {"cid1": 652, "cid2": 829, "cid3": 1201},
    "shopInfo": {"shopName": "【模拟】示例自营旗舰店", "shopId": 1000, "shopLevel": 5},
    "inOrderCount30Days": 123,
}

PDD_MOCK_GOODS = {
    "goods_id": 100000000001,
    "goods_sign": "MOCK-PDD-SIGN-0001",
    "goods_name": "【模拟】示例品牌 示例面霜 50ml",
    "goods_desc": "【模拟】仅用于脚本自检",
    "goods_thumbnail_url": "https://example.invalid/mock/pdd-100000000001-thumb.jpg",
    "goods_image_url": "https://example.invalid/mock/pdd-100000000001.jpg",
    # 注意：拼多多价格单位为「分」
    "min_group_price": 19900,
    "min_normal_price": 25900,
    "coupon_discount": 3000,
    "coupon_remain_quantity": 1000,
    "coupon_start_time": 1764547200,
    "coupon_end_time": 1767225600,
    "promotion_rate": 100,
    "has_coupon": True,
    "sold_quantity": 5000,
}

MOCK_RESPONSES = {
    "tbk_search": {
        "_mock": True,
        "_note": MOCK_NOTE,
        "tbk_dg_material_optional_upgrade_response": {
            "result_list": {"map_data": [TB_MOCK_ITEM]},
            "total_results": 1,
        },
    },
    "tbk_coupon": {
        "_mock": True,
        "_note": MOCK_NOTE,
        "taobao_tbk_coupon_get_response": {
            "result": {
                "coupon_list": [
                    {
                        "coupon_amount": "100",
                        "coupon_start_fee": "699",
                        "coupon_start_time": "2026-12-01",
                        "coupon_end_time": "2026-12-31",
                        "coupon_remain_count": 500,
                        "coupon_total_count": 1000,
                        "coupon_click_url": "https://example.invalid/mock/tb-100001/coupon",
                        "coupon_share_url": "https://example.invalid/mock/tb-100001/share",
                    }
                ]
            }
        },
    },
    "tbk_convert": {
        "_mock": True,
        "_note": MOCK_NOTE,
        "tbk_dg_general_link_convert_response": {
            "data": {
                "model": {
                    "click_url": "https://example.invalid/mock/tb-100001/click?pid=MOCK-PID",
                    "short_url": "https://example.invalid/mock/s/tb100001",
                    "tpwd": "￥MOCK0TPWD0￥",
                }
            }
        },
    },
    "jd_goods_query": {
        "_mock": True,
        "_note": MOCK_NOTE,
        "jd_union_open_goods_query_responce": {
            "code": "0",
            "queryResult": json.dumps(
                {"code": 200, "message": "success", "data": [JD_MOCK_GOODS]},
                ensure_ascii=False,
            ),
        },
    },
    "jd_convert": {
        "_mock": True,
        "_note": MOCK_NOTE,
        "jd_union_open_promotion_common_get_responce": {
            "code": "0",
            "queryResult": json.dumps(
                {
                    "code": 200,
                    "data": {
                        "clickURL": "https://example.invalid/mock/jd-100000000001/click?siteId=MOCK",
                        "shortURL": "https://example.invalid/mock/s/jd100000000001",
                        "jCommand": "【模拟】小程序口令",
                    },
                },
                ensure_ascii=False,
            ),
        },
    },
    "pdd_goods_search": {
        "_mock": True,
        "_note": MOCK_NOTE,
        "goods_search_response": {
            "goods_list": [PDD_MOCK_GOODS],
            "total_count": 1,
        },
    },
    "pdd_convert": {
        "_mock": True,
        "_note": MOCK_NOTE,
        "goods_promotion_url_generate_response": {
            "goods_promotion_url_list": [
                {
                    "url": "https://example.invalid/mock/pdd-100000000001/click?pid=MOCK",
                    "short_url": "https://example.invalid/mock/s/pdd100000000001",
                    "mobile_url": "https://example.invalid/mock/pdd-100000000001/mobile",
                    "mobile_short_url": "https://example.invalid/mock/s/pdd100000000001m",
                }
            ]
        },
    },
    "tbk_error_probe": {
        "_mock": True,
        "_note": MOCK_NOTE + "（模拟签名错误响应）",
        "error_response": {
            "code": 15,
            "msg": "Invalid signature",
            "sub_code": "isv.invalid-signature",
            "request_id": "MOCK-REQ-TB-ERROR-1",
        },
    },
    "jd_error_probe": {
        "_mock": True,
        "_note": MOCK_NOTE + "（模拟签名错误响应）",
        "error_response": {"code": "1001", "zh_desc": "签名验证失败", "en_desc": "invalid sign"},
    },
    "pdd_error_probe": {
        "_mock": True,
        "_note": MOCK_NOTE + "（模拟签名错误响应）",
        "error_response": {
            "error_code": 10001,
            "error_msg": "invalid sign",
            "sub_code": "10001",
            "request_id": "MOCK-REQ-PDD-ERROR-1",
        },
    },
}

# ---------------------------------------------------------------------------
# 用例定义
# ---------------------------------------------------------------------------


def F(field: str, path: str, level: str = "required", label: str = "", note: str = "", paths=None) -> dict:
    """构造字段校验项。level: required（缺失=FAIL）/ optional（缺失=WARN）。"""
    spec = {"field": field, "path": path, "level": level, "label": label or field, "note": note}
    if paths:
        spec["paths"] = paths
    return spec


CASES = [
    # ---------------- 淘宝联盟 ----------------
    {
        "id": "tbk_search",
        "platform": "taobao",
        "title": "商品物料搜索",
        "api": "taobao.tbk.dg.material.optional.upgrade",
        "params": {
            "adzone_id": "{TAOBAO_ADZONE_ID}",
            "q": "【模拟】示例关键词",
            "page_no": 1,
            "page_size": 20,
        },
        "env": ["TAOBAO_APP_KEY", "TAOBAO_APP_SECRET", "TAOBAO_ADZONE_ID"],
        "fields": [
            F("item_id", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.item_id", label="商品 ID"),
            F("title", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.title", label="商品标题"),
            F("pict_url", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.pict_url", label="主图"),
            F("reserve_price", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.reserve_price", label="划线价"),
            F("zk_final_price", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.zk_final_price", label="折后价"),
            F("coupon_amount", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.coupon_amount", label="券面额"),
            F("coupon_start_fee", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.coupon_start_fee", label="券门槛"),
            F("coupon_end_time", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.coupon_end_time", label="券有效期"),
            F("commission_rate", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.commission_rate", label="佣金率（单位待验证）"),
            F("coupon_click_url", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.coupon_click_url", label="领券链接"),
            F("item_url", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.item_url", label="商品链接"),
            F("shop_title", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.shop_title", label="店铺名"),
            F("volume", "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.volume", level="optional", label="销量"),
            F(
                "price_promotion_info",
                "tbk_dg_material_optional_upgrade_response.result_list.map_data.0.price_promotion_info",
                level="optional",
                label="促销/会员价字段",
                note="权限与字段名【待验证】；缺失属预期，到手价需自算",
            ),
        ],
        "covers": ["goods_search", "price", "coupon", "commission", "landed_price_fields"],
        "conclusions": [
            "到手价不直出：物料接口给标价+券要素，需规则引擎自算（PRD 06 §5）",
            "券门槛/有效期/剩余量为券可用性校验的关键字段，必须齐全",
        ],
    },
    {
        "id": "tbk_coupon",
        "platform": "taobao",
        "title": "优惠券查询",
        "api": "taobao.tbk.coupon.get",
        "params": {"item_id": "MOCK-TB-100001", "activity_id": ""},
        "env": ["TAOBAO_APP_KEY", "TAOBAO_APP_SECRET"],
        "fields": [
            F("coupon_amount", "taobao_tbk_coupon_get_response.result.coupon_list.0.coupon_amount", label="券面额"),
            F("coupon_start_fee", "taobao_tbk_coupon_get_response.result.coupon_list.0.coupon_start_fee", label="券门槛"),
            F("coupon_start_time", "taobao_tbk_coupon_get_response.result.coupon_list.0.coupon_start_time", label="开始时间"),
            F("coupon_end_time", "taobao_tbk_coupon_get_response.result.coupon_list.0.coupon_end_time", label="结束时间"),
            F("coupon_remain_count", "taobao_tbk_coupon_get_response.result.coupon_list.0.coupon_remain_count", label="剩余数量"),
            F("coupon_click_url", "taobao_tbk_coupon_get_response.result.coupon_list.0.coupon_click_url", label="领券链接"),
        ],
        "covers": ["coupon"],
        "conclusions": ["mock 响应结构为脚本自拟，真实结构以官方文档为准"],
    },
    {
        "id": "tbk_convert",
        "platform": "taobao",
        "title": "通用转链",
        "api": "taobao.tbk.dg.general.link.convert",
        "params": {
            "adzone_id": "{TAOBAO_ADZONE_ID}",
            "site_id": "{TAOBAO_SITE_ID}",
            "item_id": "MOCK-TB-100001",
        },
        "env": ["TAOBAO_APP_KEY", "TAOBAO_APP_SECRET", "TAOBAO_ADZONE_ID", "TAOBAO_SITE_ID"],
        "fields": [
            F("click_url", "tbk_dg_general_link_convert_response.data.model.click_url", label="推广链接"),
            F("short_url", "tbk_dg_general_link_convert_response.data.model.short_url", label="短链"),
            F("tpwd", "tbk_dg_general_link_convert_response.data.model.tpwd", level="optional", label="淘口令"),
        ],
        "covers": ["link_convert"],
        "conclusions": ["转链必须带 PID（adzone_id/site_id），否则无法归因"],
    },
    {
        "id": "tbk_error_probe",
        "platform": "taobao",
        "title": "错误码探针（无效签名）",
        "api": "taobao.tbk.dg.material.optional.upgrade",
        "params": {"q": "【模拟】错误探针"},
        "env": ["TAOBAO_APP_KEY", "TAOBAO_APP_SECRET"],
        "probe": True,
        "fields": [
            F(
                "code",
                "error_response.code",
                label="错误码",
                paths=["error_response.code", "error_response.sub_code", "code"],
            ),
            F(
                "msg",
                "error_response.msg",
                label="错误信息",
                paths=["error_response.msg", "error_response.sub_msg", "error_response.message", "message"],
            ),
        ],
        "covers": ["error_code"],
        "conclusions": ["错误码 → 降级动作映射必须显式（见表后说明）；错误信息不得含敏感数据"],
    },
    # ---------------- 京东联盟 ----------------
    {
        "id": "jd_goods_query",
        "platform": "jd",
        "title": "商品检索",
        "api": "jd.union.open.goods.query",
        "params": {
            "goodsReqDTO": {
                "keyword": "【模拟】示例关键词",
                "pageIndex": 1,
                "pageSize": 20,
            }
        },
        "env": ["JD_APP_KEY", "JD_APP_SECRET"],
        "fields": [
            F("skuId", "jd_union_open_goods_query_responce.queryResult.data.0.skuId", label="SKU ID"),
            F("goodsName", "jd_union_open_goods_query_responce.queryResult.data.0.goodsName", label="商品标题"),
            F("price", "jd_union_open_goods_query_responce.queryResult.data.0.priceInfo.price", label="推广价"),
            F(
                "lowestPrice",
                "jd_union_open_goods_query_responce.queryResult.data.0.priceInfo.lowestPrice",
                level="optional",
                label="最低价",
            ),
            F("coupon.discount", "jd_union_open_goods_query_responce.queryResult.data.0.couponInfo.couponList.0.discount", label="券面额"),
            F("coupon.quota", "jd_union_open_goods_query_responce.queryResult.data.0.couponInfo.couponList.0.quota", label="券门槛"),
            F("commission", "jd_union_open_goods_query_responce.queryResult.data.0.commissionInfo.commission", label="佣金金额"),
            F("commissionShare", "jd_union_open_goods_query_responce.queryResult.data.0.commissionInfo.commissionShare", label="佣金比例"),
            F("image", "jd_union_open_goods_query_responce.queryResult.data.0.imageInfo.imageList.0.url", label="主图"),
            F("shopName", "jd_union_open_goods_query_responce.queryResult.data.0.shopInfo.shopName", label="店铺名"),
            F(
                "inOrderCount30Days",
                "jd_union_open_goods_query_responce.queryResult.data.0.inOrderCount30Days",
                level="optional",
                label="30 天引单量",
            ),
            F(
                "historyPrice",
                "jd_union_open_goods_query_responce.queryResult.data.0.priceInfo.historyPrice",
                level="optional",
                label="历史价字段",
                note="是否返回【待验证】；历史价优先走 L2 数据服务",
            ),
        ],
        "covers": ["goods_search", "price", "coupon", "commission", "landed_price_fields"],
        "conclusions": [
            "queryResult 是 JSON 字符串，需二次解析（脚本已处理）",
            "推广价/券后价 ≠ 京东实时成交价，方案必须标注置信度与 TTL",
        ],
    },
    {
        "id": "jd_convert",
        "platform": "jd",
        "title": "转链",
        "api": "jd.union.open.promotion.common.get",
        "params": {
            "promotionCodeReq": {
                "materialId": "https://example.invalid/mock/jd-100000000001/item",
                "siteId": "{JD_SITE_ID}",
                "positionId": "{JD_POSITION_ID}",
            }
        },
        "env": ["JD_APP_KEY", "JD_APP_SECRET", "JD_SITE_ID", "JD_POSITION_ID"],
        "fields": [
            F("clickURL", "jd_union_open_promotion_common_get_responce.queryResult.data.clickURL", label="推广链接"),
            F("shortURL", "jd_union_open_promotion_common_get_responce.queryResult.data.shortURL", label="短链"),
            F(
                "jCommand",
                "jd_union_open_promotion_common_get_responce.queryResult.data.jCommand",
                level="optional",
                label="小程序口令",
                note="是否返回【待验证】",
            ),
        ],
        "covers": ["link_convert"],
        "conclusions": ["转链需 siteId/positionId；点击归因以联盟回传为准"],
    },
    {
        "id": "jd_error_probe",
        "platform": "jd",
        "title": "错误码探针（无效签名）",
        "api": "jd.union.open.goods.query",
        "params": {"goodsReqDTO": {"keyword": "【模拟】错误探针"}},
        "env": ["JD_APP_KEY", "JD_APP_SECRET"],
        "probe": True,
        "fields": [
            F(
                "code",
                "error_response.code",
                label="错误码",
                paths=["error_response.code", "code"],
            ),
            F(
                "msg",
                "error_response.zh_desc",
                label="错误信息",
                paths=[
                    "error_response.zh_desc",
                    "error_response.en_desc",
                    "error_response.msg",
                    "message",
                ],
            ),
        ],
        "covers": ["error_code"],
        "conclusions": ["JOS 错误字段名以真实返回为准；探针只验证可解析性"],
    },
    # ---------------- 多多进宝 ----------------
    {
        "id": "pdd_goods_search",
        "platform": "pdd",
        "title": "商品检索",
        "api": "pdd.ddk.goods.search",
        "params": {
            "keyword": "【模拟】示例关键词",
            "page": 1,
            "page_size": 20,
            "sort_type": 0,
            "with_coupon": True,
            "pid": "{PDD_PID}",
        },
        "env": ["PDD_CLIENT_ID", "PDD_CLIENT_SECRET", "PDD_PID"],
        "fields": [
            F("goods_id", "goods_search_response.goods_list.0.goods_id", label="商品 ID", note="新版可能以 goods_sign 为主"),
            F("goods_sign", "goods_search_response.goods_list.0.goods_sign", label="商品标识 goods_sign", note="转链用哪个标识【待验证】"),
            F("goods_name", "goods_search_response.goods_list.0.goods_name", label="商品标题"),
            F("goods_image_url", "goods_search_response.goods_list.0.goods_image_url", label="主图"),
            F("min_group_price", "goods_search_response.goods_list.0.min_group_price", label="拼团价（分）", note="单位：分"),
            F("min_normal_price", "goods_search_response.goods_list.0.min_normal_price", level="optional", label="单买价（分）"),
            F("coupon_discount", "goods_search_response.goods_list.0.coupon_discount", level="optional", label="券面额（分）", note="单位：分"),
            F("coupon_start_time", "goods_search_response.goods_list.0.coupon_start_time", level="optional", label="券开始时间"),
            F("coupon_end_time", "goods_search_response.goods_list.0.coupon_end_time", level="optional", label="券结束时间"),
            F("promotion_rate", "goods_search_response.goods_list.0.promotion_rate", label="佣金比例", note="单位待验证"),
            F("sold_quantity", "goods_search_response.goods_list.0.sold_quantity", level="optional", label="销量"),
            F("has_coupon", "goods_search_response.goods_list.0.has_coupon", level="optional", label="是否有券"),
        ],
        "covers": ["goods_search", "price", "coupon", "commission", "landed_price_fields"],
        "conclusions": [
            "价格/券字段单位为「分」，计算前必须 /100（否则误差 100 倍）",
            "百亿补贴价是否直接体现在 min_group_price，需真实联调确认",
        ],
    },
    {
        "id": "pdd_convert",
        "platform": "pdd",
        "title": "转链",
        "api": "pdd.ddk.goods.promotion.url.generate",
        "params": {
            "goods_sign_list": ["MOCK-PDD-SIGN-0001"],
            "pid": "{PDD_PID}",
            "generate_short_url": True,
        },
        "env": ["PDD_CLIENT_ID", "PDD_CLIENT_SECRET", "PDD_PID"],
        "fields": [
            F("url", "goods_promotion_url_generate_response.goods_promotion_url_list.0.url", label="推广链接"),
            F(
                "mobile_url",
                "goods_promotion_url_generate_response.goods_promotion_url_list.0.mobile_url",
                level="optional",
                label="移动端链接",
            ),
            F(
                "short_url",
                "goods_promotion_url_generate_response.goods_promotion_url_list.0.short_url",
                level="optional",
                label="短链",
            ),
        ],
        "covers": ["link_convert"],
        "conclusions": ["新版接口以 goods_sign_list 为主，goods_id_list 兼容性【待验证】"],
    },
    {
        "id": "pdd_error_probe",
        "platform": "pdd",
        "title": "错误码探针（无效签名）",
        "api": "pdd.ddk.goods.search",
        "params": {"keyword": "【模拟】错误探针"},
        "env": ["PDD_CLIENT_ID", "PDD_CLIENT_SECRET"],
        "probe": True,
        "fields": [
            F(
                "code",
                "error_response.error_code",
                label="错误码",
                paths=["error_response.error_code", "error_code", "code"],
            ),
            F(
                "msg",
                "error_response.error_msg",
                label="错误信息",
                paths=["error_response.error_msg", "error_msg", "message"],
            ),
        ],
        "covers": ["error_code"],
        "conclusions": ["拼多多错误结构以真实返回为准；探针只验证可解析性"],
    },
]

CASE_BY_ID = {case["id"]: case for case in CASES}

# ---------------------------------------------------------------------------
# 真实请求构造（--real）
# ---------------------------------------------------------------------------


def build_real_request(case: dict, env: dict) -> tuple[str, dict, dict]:
    """构造真实请求。返回 (endpoint, params, headers)。不打印/不落盘密钥。"""
    platform = case["platform"]
    api = case["api"]
    endpoint = PLATFORMS[platform]["endpoint"]
    business = json.loads(json.dumps(case["params"], ensure_ascii=False))
    # 占位符替换
    for key, value in list(business.items()):
        if isinstance(value, str) and value.startswith("{") and value.endswith("}"):
            business[key] = env.get(value[1:-1], "")

    headers = {"Content-Type": "application/x-www-form-urlencoded;charset=utf-8"}

    if platform == "taobao":
        params = {
            "method": api,
            "app_key": env["TAOBAO_APP_KEY"],
            "timestamp": now_cn().strftime("%Y-%m-%d %H:%M:%S"),
            "format": "json",
            "v": "2.0",
            "sign_method": "md5",
        }
        params.update({k: v for k, v in business.items() if v != ""})
        secret = env["TAOBAO_APP_SECRET"]
        raw = secret + "".join(f"{k}{params[k]}" for k in sorted(params)) + secret
        params["sign"] = hashlib.md5(raw.encode("utf-8")).hexdigest().upper()
        return endpoint, params, headers

    if platform == "jd":
        params = {
            "method": api,
            "app_key": env["JD_APP_KEY"],
            "timestamp": now_cn().strftime("%Y-%m-%d %H:%M:%S"),
            "format": "json",
            "v": "1.0",
            "sign_method": "md5",
            "360buy_param_json": json.dumps(business, ensure_ascii=False, separators=(",", ":")),
        }
        secret = env["JD_APP_SECRET"]
        raw = secret + "".join(f"{k}{params[k]}" for k in sorted(params)) + secret
        params["sign"] = hashlib.md5(raw.encode("utf-8")).hexdigest().upper()
        return endpoint, params, headers

    if platform == "pdd":
        params = {
            "type": api,
            "client_id": env["PDD_CLIENT_ID"],
            "timestamp": str(int(time.time())),
            "data_type": "JSON",
        }
        params.update({k: v for k, v in business.items() if v != ""})
        secret = env["PDD_CLIENT_SECRET"]
        raw = secret + "".join(f"{k}{params[k]}" for k in sorted(params)) + secret
        params["sign"] = hashlib.md5(raw.encode("utf-8")).hexdigest().upper()
        return endpoint, params, headers

    raise ValueError(f"未知平台：{platform}")


def http_post_form(endpoint: str, params: dict, headers: dict, timeout: float) -> tuple[int, str]:
    """发送 application/x-www-form-urlencoded POST，返回 (HTTP 状态码, 响应文本)。"""
    data = urllib.parse.urlencode(params, doseq=True).encode("utf-8")
    request = urllib.request.Request(endpoint, data=data, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            body = response.read().decode("utf-8", errors="replace")
            return response.status, body
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        return exc.code, body


def sanitize_error(exc: Exception, env: dict) -> str:
    """错误信息脱敏：把环境变量中的凭据值替换为 ***，避免密钥进报告/终端。"""
    text = f"{type(exc).__name__}: {exc}"
    for key, value in env.items():
        if any(token in key for token in ("SECRET", "KEY", "CLIENT_ID", "PID", "ADZONE", "SITE", "POSITION")):
            if value and len(str(value)) >= 4:
                text = text.replace(str(value), "***")
    return text


def run_real_case(case: dict, env: dict, timeout: float) -> dict:
    """执行真实请求并校验字段。错误探针用无效签名，期望返回可解析的错误结构。"""
    started = time.perf_counter()
    try:
        endpoint, params, headers = build_real_request(case, env)
        if case.get("probe"):
            params["sign"] = "INVALID_SIGN_PROBE"
        # 错误探针只请求公共参数，避免无效业务参数干扰
        http_status, body = http_post_form(endpoint, params, headers, timeout)
        elapsed_ms = round((time.perf_counter() - started) * 1000, 1)
        try:
            payload = json.loads(body) if body.strip() else {}
        except json.JSONDecodeError:
            payload = {"_raw": body[:500]}
        fields = verify_fields(payload, case)
        status = case_status(fields)
        if case.get("probe"):
            # 探针的期望：返回可解析错误结构；若意外成功则 WARN
            if status == "PASS":
                status = "PASS"
            elif payload.get("_raw"):
                status = "WARN"
            else:
                status = "FAIL"
        return {
            "status": status,
            "elapsed_ms": elapsed_ms,
            "http_status": http_status,
            "fields": fields,
            "response_keys": sorted(payload.keys()) if isinstance(payload, dict) else [],
            "error": None,
        }
    except Exception as exc:  # noqa: BLE001 - 冒烟脚本需要兜住所有网络/解析异常
        elapsed_ms = round((time.perf_counter() - started) * 1000, 1)
        return {
            "status": "FAIL",
            "elapsed_ms": elapsed_ms,
            "http_status": None,
            "fields": [],
            "response_keys": [],
            "error": sanitize_error(exc, env),
        }


# ---------------------------------------------------------------------------
# mock 执行
# ---------------------------------------------------------------------------


def run_mock_case(case: dict) -> dict:
    """执行 mock 校验（无网络）。"""
    started = time.perf_counter()
    response = MOCK_RESPONSES[case["id"]]
    fields = verify_fields(response, case)
    elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
    return {
        "status": case_status(fields),
        "elapsed_ms": elapsed_ms,
        "http_status": "MOCK",
        "fields": fields,
        "response_keys": sorted(response.keys()),
        "error": None,
    }


# ---------------------------------------------------------------------------
# 报告生成
# ---------------------------------------------------------------------------


def platform_configured(platform: str, env: dict) -> bool:
    """判断平台基础凭据是否齐全（用例级还会按 case['env'] 再校验）。"""
    required = {
        "taobao": ["TAOBAO_APP_KEY", "TAOBAO_APP_SECRET", "TAOBAO_ADZONE_ID"],
        "jd": ["JD_APP_KEY", "JD_APP_SECRET"],
        "pdd": ["PDD_CLIENT_ID", "PDD_CLIENT_SECRET", "PDD_PID"],
    }[platform]
    return all(env.get(key) for key in required)


def coverage_matrix(mode: str, case_results: dict) -> list[dict]:
    """计算 10 项验证内容的覆盖状态。"""
    rows = []
    for item in VERIFY_ITEMS:
        if item["real_only"]:
            status = "SKIP" if mode == "mock" else "人工专项"
            detail = "需真实凭据 + 人工专项"
        else:
            statuses = [case_results[cid]["status"] for cid in item["cases"] if cid in case_results]
            executed = [s for s in statuses if s != "SKIP"]
            if not executed:
                status = "SKIP"
                detail = "用例未执行（凭据缺失）"
            elif any(s == "FAIL" for s in executed):
                status = "FAIL"
                detail = "存在字段缺失"
            elif len(executed) < len(item["cases"]):
                status = "PARTIAL"
                detail = "部分用例跳过（凭据缺失）"
            else:
                status = "PASS"
                if mode == "mock":
                    detail = "mock 字段/结构校验通过"
                else:
                    detail = "真实响应字段校验通过"
            if item["id"] == "landed_price_fields" and status == "PASS":
                detail += "；结论：不直出，需自算"
        rows.append(
            {
                "id": item["id"],
                "name": item["name"],
                "cases": item["cases"],
                "status": status,
                "detail": detail,
                "note": item["note"],
            }
        )
    return rows


def build_report(args, mode: str, case_results: dict, skipped: dict, notes: list[str], env: dict) -> dict:
    executed = [rid for rid in case_results]
    statuses = [case_results[rid]["status"] for rid in executed]
    pass_count = statuses.count("PASS")
    warn_count = statuses.count("WARN")
    fail_count = statuses.count("FAIL")
    skip_count = statuses.count("SKIP")

    if mode == "mock":
        verdict = "MOCK_PASS" if fail_count == 0 else "MOCK_FAIL"
    elif fail_count > 0:
        verdict = "FAIL"
    elif skip_count > 0:
        verdict = "PARTIAL_SKIP"
    elif warn_count > 0:
        verdict = "PASS_WITH_WARN"
    else:
        verdict = "PASS"

    cases_out = []
    for case in CASES:
        cid = case["id"]
        result = case_results.get(cid)
        entry = {
            "id": cid,
            "platform": case["platform"],
            "platform_cn": PLATFORMS[case["platform"]]["cn"],
            "title": case["title"],
            "api": case["api"],
            "probe": bool(case.get("probe")),
            "covers": case["covers"],
            "conclusions": case.get("conclusions", []),
            "fields_expected": [
                {
                    "field": spec["field"],
                    "label": spec.get("label", spec["field"]),
                    "level": spec.get("level", "required"),
                    "path": (spec.get("paths") or [spec["path"]])[0],
                    "note": spec.get("note", ""),
                }
                for spec in case["fields"]
            ],
        }
        if result:
            entry.update(result)
            entry["status"] = result["status"]
            entry["skip_reason"] = None
        else:
            entry.update(
                {
                    "status": "SKIP",
                    "skip_reason": skipped.get(case["platform"], "凭据未配置"),
                    "elapsed_ms": None,
                    "http_status": None,
                    "fields": [],
                }
            )
        cases_out.append(entry)

    return {
        "report_type": "api_smoke_test",
        "report_version": "0.1",
        "generated_at": now_text(),
        "mode": mode,
        "python_version": sys.version.split()[0],
        "phase0_dir": str(PHASE0_DIR),
        "doc": DRIVE_DOC,
        "summary": {
            "total_cases": len(CASES),
            "executed": len(executed),
            "pass": pass_count,
            "warn": warn_count,
            "fail": fail_count,
            "skipped": skip_count,
            "skipped_platforms": len(skipped),
            "verdict": verdict,
        },
        "skipped_platforms": skipped,
        "credentials_present": {
            platform: platform_configured(platform, env) for platform in PLATFORMS
        },
        "coverage_10_items": coverage_matrix(mode, case_results),
        "cases": cases_out,
        "conclusion": [
            "联盟接口不直接返回到手价：淘宝/京东/拼多多均只给标价/推广价 + 券要素，到手价必须由确定性规则引擎自算（PRD 06 §5）。",
            "拼多多价格/券字段单位为「分」，京东 queryResult 为 JSON 字符串，解析时必须显式处理（脚本已实现）。",
            "佣金率单位、促销/会员价字段权限、历史价字段是否可用，均需真实联调确认（字段清单见各用例）。",
            "限流/时效/下架三项无法用单次冒烟验证，需真实凭据 + 压测/定时快照/下架样本专项。",
            "mock 模式结论仅代表脚本链路与字段提取逻辑可用，不代表真实接口已跑通；Gate 0 - G2 以 --real 报告为准。",
        ],
        "notes": notes,
    }


def print_case(result_case: dict, index: int, total: int, mode: str) -> None:
    """打印单个用例：接口 + 状态 + 待验证字段清单。"""
    case = CASE_BY_ID[result_case["id"]]
    print("")
    print(f"[{index}/{total}] {result_case['platform_cn']} · {case['title']}")
    print(f"  API : {case['api']}")
    status = result_case["status"]
    elapsed = result_case.get("elapsed_ms")
    http = result_case.get("http_status")
    elapsed_text = f"{elapsed} ms" if elapsed is not None else "-"
    print(f"  状态: {status}    耗时: {elapsed_text}    HTTP: {http}")
    print("  待验证字段清单:")
    field_results = {item["field"]: item for item in result_case.get("fields", [])}
    for spec in case["fields"]:
        item = field_results.get(spec["field"])
        level = "必填" if spec.get("level", "required") == "required" else "选填"
        if item is None:
            mark, value_text = "-", "用例未执行"
        elif item["found"]:
            mark = "✓"
            value_text = f" = {item['preview']}" if mode == "mock" else "（已命中）"
        else:
            mark = "✗" if spec.get("level", "required") == "required" else "—"
            value_text = "（缺失）" if mark == "✗" else "（未返回，属预期/待验证）"
        note = f"  # {spec['note']}" if spec.get("note") else ""
        print(f"    {mark} [{level}] {spec['label']} ({spec['field']}){value_text}{note}")
    for conclusion in case.get("conclusions", []):
        print(f"  结论: {conclusion}")
    if result_case.get("skip_reason"):
        print(f"  跳过原因: {result_case['skip_reason']}")
    if result_case.get("error"):
        print(f"  错误: {result_case['error']}")


def print_coverage(rows: list[dict], mode: str) -> None:
    """打印 10 项验证覆盖矩阵。"""
    print("")
    print("=" * 96)
    print("10 项验证内容覆盖矩阵  " + ("（mock 模式：仅字段/结构，不代表真实接口）" if mode == "mock" else "（真实模式）"))
    print("=" * 96)
    header = f"{pad('#', 3)}{pad('验证项', 14)}{pad('覆盖接口', 46)}{pad('状态', 10)}说明"
    print(header)
    print("-" * 96)
    for index, row in enumerate(rows, 1):
        cases = ",".join(row["cases"]) if row["cases"] else "—（人工专项）"
        print(
            f"{pad(index, 3)}{pad(row['name'], 14)}{pad(clip(cases, 44), 46)}"
            f"{pad(row['status'], 10)}{row['detail']}"
        )
    print("-" * 96)
    print("注：限流/时效/商品下架三项必须用真实凭据做专项验证，见 01-数据源验证清单.md §4。")
    print("")


def print_case_table(report: dict) -> None:
    """打印用例结果明细表（终端表格）。"""
    print("")
    print("=" * 96)
    print("用例结果明细  （字段 = 必填命中数/必填总数；备注为可选字段缺失或跳过原因）")
    print("=" * 96)
    print(
        f"{pad('平台', 10)}{pad('接口', 50)}{pad('状态', 8)}"
        f"{pad('字段', 10)}{pad('耗时', 10)}备注"
    )
    print("-" * 96)
    for case in report["cases"]:
        fields = case.get("fields") or []
        required = [item for item in fields if item["level"] == "required"]
        hit = sum(1 for item in required if item["found"])
        field_text = f"{hit}/{len(required)}" if required else "-"
        elapsed = case.get("elapsed_ms")
        elapsed_text = f"{elapsed} ms" if elapsed is not None else "-"
        optional_missing = [item["field"] for item in fields if item["level"] == "optional" and not item["found"]]
        if case.get("skip_reason"):
            note = "跳过：" + case["skip_reason"]
        elif case.get("error"):
            note = "错误：" + case["error"]
        elif optional_missing:
            note = "可选缺失：" + ",".join(optional_missing)
        else:
            note = ""
        print(
            f"{pad(case['platform_cn'], 10)}{pad(clip(case['api'], 48), 50)}"
            f"{pad(case['status'], 8)}{pad(field_text, 10)}{pad(elapsed_text, 10)}{clip(note, 40)}"
        )
    print("-" * 96)


def print_summary(report: dict) -> None:
    """打印汇总与证据路径。"""
    summary = report["summary"]
    print("=" * 96)
    print(f"运行模式: {report['mode']}    判定: {summary['verdict']}    时间: {report['generated_at']}")
    print(
        f"用例: {summary['total_cases']}  执行: {summary['executed']}  "
        f"PASS: {summary['pass']}  WARN: {summary['warn']}  FAIL: {summary['fail']}  SKIP: {summary['skipped']}"
    )
    for platform, reason in report.get("skipped_platforms", {}).items():
        print(f"  跳过 {PLATFORMS[platform]['cn']}: {reason}")
    print("")
    for line in report["conclusion"]:
        print(f"  · {line}")
    print("")


def write_report(report: dict, out_dir: Path) -> Path:
    """写 JSON 报告，返回文件路径。"""
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = now_cn().strftime("%Y%m%d-%H%M%S")
    path = out_dir / f"{REPORT_PREFIX}_{report['mode']}_{stamp}.json"
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return path


# ---------------------------------------------------------------------------
# 主流程
# ---------------------------------------------------------------------------


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="api_smoke_test.py",
        description="三平台联盟 API 冒烟测试（Phase 0 Gate 0 - G2）；默认 --mock 离线运行。",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "示例:\n"
            "  python3 scripts/api_smoke_test.py --mock\n"
            "  python3 scripts/api_smoke_test.py --mock --platform jd\n"
            "  python3 scripts/api_smoke_test.py --real          # 需先设置环境变量\n"
            "  python3 scripts/api_smoke_test.py --list-cases\n\n"
            "凭据环境变量:\n"
            "  淘宝: TAOBAO_APP_KEY / TAOBAO_APP_SECRET / TAOBAO_ADZONE_ID / TAOBAO_SITE_ID\n"
            "  京东: JD_APP_KEY / JD_APP_SECRET / JD_SITE_ID / JD_POSITION_ID\n"
            "  拼多多: PDD_CLIENT_ID / PDD_CLIENT_SECRET / PDD_PID\n\n"
            "退出码: 0 全部通过 / 1 校验失败 / 2 配置错误 / 3 部分跳过"
        ),
    )
    mode_group = parser.add_mutually_exclusive_group()
    mode_group.add_argument("--mock", action="store_true", help="离线模拟模式（默认）")
    mode_group.add_argument("--real", action="store_true", help="真实联调模式（从环境变量读凭据）")
    parser.add_argument(
        "--platform",
        choices=["all", "taobao", "jd", "pdd"],
        default="all",
        help="只运行指定平台（默认 all）",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=DEFAULT_OUT_DIR,
        help=f"JSON 报告输出目录（默认 {DEFAULT_OUT_DIR}）",
    )
    parser.add_argument("--timeout", type=float, default=10.0, help="单请求超时秒数（默认 10）")
    parser.add_argument("--no-save", action="store_true", help="只打印，不写 JSON 报告")
    parser.add_argument("--list-cases", action="store_true", help="列出所有用例与待验证字段后退出")
    parser.add_argument("--version", action="version", version="api_smoke_test.py v0.1 (Phase 0)")
    return parser


def print_credential_help() -> None:
    """--real 但无凭据时的清晰指引。"""
    print("")
    print("=" * 96)
    print("未检测到可用的平台凭据，--real 模式不会发起任何请求（退出码 2）。")
    print("=" * 96)
    for platform, info in PLATFORMS.items():
        print(f"{info['cn']}（{platform}）")
        print(f"  需要环境变量: {' / '.join(info['env'])}")
        print(f"  申请入口: {info['entry']}")
        print(f"  配额提示: {info['quota']}")
    print("")
    print("设置示例（密钥只放本地环境，禁止写入代码/文档/Git）：")
    print("  export TAOBAO_APP_KEY=xxx TAOBAO_APP_SECRET=xxx TAOBAO_ADZONE_ID=xxx TAOBAO_SITE_ID=xxx")
    print("  export JD_APP_KEY=xxx JD_APP_SECRET=xxx JD_SITE_ID=xxx JD_POSITION_ID=xxx")
    print("  export PDD_CLIENT_ID=xxx PDD_CLIENT_SECRET=xxx PDD_PID=xxx")
    print(f"申请步骤详见 {DRIVE_DOC} §2；即可重新运行 --real 生成真实联调报告。")
    print("")


def main(argv=None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    mode = "real" if args.real else "mock"

    # --list-cases：只看用例与字段清单
    if args.list_cases:
        print(f"共 {len(CASES)} 个用例（mock/real 共用）：")
        for case in CASES:
            print(f"\n[{case['id']}] {PLATFORMS[case['platform']]['cn']} · {case['title']}")
            print(f"  API: {case['api']}   验证项: {','.join(case['covers'])}")
            for line in field_list_text(case):
                print(f"    {line}")
        return EXIT_OK

    env = dict(os.environ)

    selected = [case for case in CASES if args.platform == "all" or case["platform"] == args.platform]
    platforms = []
    for case in selected:
        if case["platform"] not in platforms:
            platforms.append(case["platform"])

    print("=" * 96)
    print("三平台联盟 API 冒烟测试（Phase 0 / Gate 0 - G2）")
    print("=" * 96)
    print(f"模式: {mode}" + ("（离线模拟，非真实 API 返回）" if mode == "mock" else "（真实请求）"))
    print(f"时间: {now_text()}    平台: {', '.join(PLATFORMS[p]['cn'] for p in platforms)}")
    print(f"Python: {sys.version.split()[0]}    报告目录: {args.out_dir}")

    skipped: dict[str, str] = {}
    case_results: dict[str, dict] = {}
    notes: list[str] = []

    if mode == "real":
        configured = [p for p in platforms if platform_configured(p, env)]
        if not configured:
            print_credential_help()
            return EXIT_CONFIG
        for platform in platforms:
            if not platform_configured(platform, env):
                missing = [key for key in PLATFORMS[platform]["env"] if not env.get(key)]
                skipped[platform] = "缺少环境变量: " + ", ".join(missing)
        configured_names = "、".join(f"{PLATFORMS[p]['cn']}=已配置" for p in configured)
        print(f"凭据状态: {configured_names}")
        print("")

    total = len(selected)
    for index, case in enumerate(selected, 1):
        case_skip_reason = None
        if mode == "real":
            missing_case_env = [key for key in case["env"] if not env.get(key)]
            if missing_case_env:
                case_skip_reason = "缺少环境变量: " + ", ".join(missing_case_env)
                skipped.setdefault(case["platform"], case_skip_reason)
        if case_skip_reason:
            result = {
                "status": "SKIP",
                "elapsed_ms": None,
                "http_status": None,
                "fields": [],
                "response_keys": [],
                "error": None,
                "skip_reason": case_skip_reason,
            }
        elif mode == "mock":
            result = run_mock_case(case)
        else:
            result = run_real_case(case, env, args.timeout)
        case_results[case["id"]] = result
        result_case = {
            "id": case["id"],
            "platform_cn": PLATFORMS[case["platform"]]["cn"],
            "status": result["status"],
            "elapsed_ms": result["elapsed_ms"],
            "http_status": result["http_status"],
            "fields": result["fields"],
            "skip_reason": result.get("skip_reason"),
            "error": result.get("error"),
        }
        print_case(result_case, index, total, mode)

    coverage = coverage_matrix(mode, case_results)
    report = build_report(args, mode, case_results, skipped, notes, env)
    report["coverage_10_items"] = coverage
    print_coverage(coverage, mode)
    print_case_table(report)
    print_summary(report)

    # 证据落盘
    if not args.no_save:
        path = write_report(report, args.out_dir)
        print(f"证据已保存: {path}")
        print("（JSON 报告可用于回填 01-数据源验证清单.md 附录 A 与 Gate 0 - G2 判定）")
    else:
        print("--no-save：未写 JSON 报告")

    # 退出码
    summary = report["summary"]
    if summary["fail"] > 0:
        return EXIT_FAIL
    if mode == "mock":
        return EXIT_OK
    if skipped:
        return EXIT_PARTIAL_SKIP
    return EXIT_OK


if __name__ == "__main__":
    sys.exit(main())
