#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""截图识别评测脚本（Phase 0 / Gate 0 - G4）

读取 predictions.jsonl 与 labels.jsonl（按 id join），计算 PRD 03 F4.4 / PRD 07 §4 要求的指标：
  1. 品牌准确率、型号准确率、品牌+型号联合准确率
  2. 规格准确率（容量/颜色/版本/成色，字段级 + 整条）
  3. 识别置信度校准（ECE / Brier / 可靠性分桶）
  4. 结算页实付金额识别（MAE、误差≤1 元准确率、MAPE）
  5. 优惠明细完整率（按类型+金额匹配，micro recall / precision）
  6. 核价与估算差异分布（分桶、均值/中位数/P90、按平台）

输出
----
- Markdown 评测报告（人读，含混淆矩阵/校准表/差异分布）
- JSON 指标明细（机读，供看板与回归）
默认输出到 phase0/03-截图识别/evidence/。

数据要求
--------
- labels.jsonl 每行一个金标样本，字段见 03-截图识别/01-测试集采集与标注规范.md §4。
- predictions.jsonl 每行一个预测，id 与 labels 对应。
- 缺字段/缺预测/缺样本时脚本不崩溃：跳过该指标并写入 warnings；样本量不足时标注
  「INSUFFICIENT，不下结论」，绝不用小样本硬判定通过/不通过。

退出码
------
0 报告已生成且无门槛 FAIL
1 存在门槛 FAIL（仅当该指标样本量 ≥ --reliable-samples 时才判定）
2 输入/配置错误（文件不存在、无可匹配样本等）
3 全部指标均无法评估（数据不足）

示例
----
    cd phase0
    python3 scripts/eval_screenshots.py
    python3 scripts/eval_screenshots.py --pred 03-截图识别/pred_labels.jsonl \
        --labels 03-截图识别/seed_labels.jsonl
    python3 scripts/eval_screenshots.py --help
"""

from __future__ import annotations

import argparse
import json
import math
import statistics
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
PHASE0_DIR = SCRIPT_DIR.parent
DEFAULT_DATA_DIR = PHASE0_DIR / "03-截图识别"
DEFAULT_OUT_DIR = DEFAULT_DATA_DIR / "evidence"
DEFAULT_PRED = DEFAULT_DATA_DIR / "pred_labels.jsonl"
DEFAULT_LABELS = DEFAULT_DATA_DIR / "seed_labels.jsonl"

TZ_CN = timezone(timedelta(hours=8))
METRIC_VERSION = "0.1"
REPORT_PREFIX = "eval_report"

EXIT_OK = 0
EXIT_FAIL = 1
EXIT_INPUT_ERROR = 2
EXIT_INSUFFICIENT = 3

# 通过门槛（PRD 明确来源的照抄，其余标 [假设] 待产品确认）
THRESHOLDS = {
    "brand_accuracy": {"value": 0.90, "compare": "gte", "source": "[假设] 品牌单指标建议门槛"},
    "model_accuracy": {"value": 0.85, "compare": "gte", "source": "[假设] 型号单指标建议门槛"},
    "brand_model_accuracy": {
        "value": 0.85,
        "compare": "gte",
        "source": "PRD 07 §4 / Phase 0 G4：品牌+型号识别准确率 ≥85%",
    },
    "spec_all_accuracy": {"value": 0.85, "compare": "gte", "source": "[假设] 规格整条全对率"},
    "confidence_ece": {"value": 0.10, "compare": "lte", "source": "[假设] ECE ≤0.10 视为校准可接受"},
    "checkout_paid_accuracy_1": {
        "value": 0.95,
        "compare": "gte",
        "source": "PRD 03 F4.4：结算页实付金额识别准确率 ≥95%",
    },
    "checkout_paid_mae": {"value": 5.0, "compare": "lte", "source": "[假设] MAE ≤5 元"},
    "promo_completeness": {
        "value": 0.90,
        "compare": "gte",
        "source": "PRD 03 F4.4：优惠明细完整率 ≥90%",
    },
    "estimate_diff_within_5": {"value": 0.80, "compare": "gte", "source": "[假设] 估算与核价差 ≤5 元比例"},
}

# 品牌别名（真实数据可在评测前扩充；seed 数据无需别名）
BUILTIN_BRAND_ALIASES = {
    "apple": "苹果",
    "appleinc": "苹果",
    "huawei": "华为",
    "xiaomi": "小米",
    "mi": "小米",
    "samsung": "三星",
    "sony": "索尼",
    "nike": "耐克",
    "adidas": "阿迪达斯",
    "loreal": "欧莱雅",
}

SPEC_FIELDS = ["capacity", "color", "version", "condition"]

PROMO_TYPES = [
    "店铺券",
    "平台券",
    "品类券",
    "满减",
    "红包",
    "支付立减",
    "会员价",
    "国补",
    "平台补贴",
    "其他",
]


# ---------------------------------------------------------------------------
# 基础工具
# ---------------------------------------------------------------------------


def now_cn() -> datetime:
    return datetime.now(TZ_CN)


def now_text() -> str:
    return now_cn().isoformat(timespec="seconds")


def load_jsonl(path: Path) -> tuple[list[dict], list[str]]:
    """读取 JSONL；坏行跳过并记录警告，不中断评测。"""
    warnings: list[str] = []
    records: list[dict] = []
    if not path.exists():
        raise FileNotFoundError(f"文件不存在：{path}")
    with path.open("r", encoding="utf-8") as handle:
        for line_no, line in enumerate(handle, 1):
            stripped = line.strip()
            if not stripped:
                continue
            try:
                item = json.loads(stripped)
            except json.JSONDecodeError as exc:
                warnings.append(f"{path.name} 第 {line_no} 行 JSON 解析失败，已跳过：{exc}")
                continue
            if not isinstance(item, dict) or not item.get("id"):
                warnings.append(f"{path.name} 第 {line_no} 行缺少 id 字段，已跳过")
                continue
            records.append(item)
    return records, warnings


def normalize_text(value) -> str:
    """文本归一：NFKC、大小写、去空白与常见标点。"""
    if value is None:
        return ""
    text = unicodedata.normalize("NFKC", str(value)).casefold().strip()
    for char in [" ", "\t", "\n", "·", "-", "_", "/", "（", "）", "(", ")", "【", "】", "[]"]:
        text = text.replace(char, "")
    return text


def normalize_brand(value, alias: dict) -> str:
    text = normalize_text(value)
    return alias.get(text, text)


def normalize_model(value) -> str:
    """型号归一：去空白/连字符，统一大小写（保留字母数字与 CJK）。"""
    return normalize_text(value)


def normalize_spec_value(field: str, value) -> str:
    """规格字段归一，金额/容量单位统一。"""
    text = normalize_text(value)
    if not text:
        return ""
    if field == "capacity":
        # 256g / 256gb / 256吉字节 -> 256gb；50ml 保持
        text = text.replace("gb", "g")
        text = text.replace("毫安时", "mah").replace("毫安", "mah")
        if text.isdigit():
            text += "g"  # 未带单位的纯数字按存储容量处理（需标注数据时避免）
        return text
    if field == "version":
        mapping = {
            "国行": "国行", "大陆版": "国行", "大陆": "国行", "内地版": "国行", "cn": "国行",
            "港版": "港版", "港行": "港版", "hk": "港版",
            "美版": "美版", "us": "美版", "日版": "日版", "jp": "日版",
            "海外版": "海外版", "国际版": "海外版",
        }
        return mapping.get(text, text)
    if field == "condition":
        mapping = {
            "全新": "全新", "新": "全新", "未拆封": "全新",
            "官翻": "官翻", "官方翻新": "官翻", "翻新": "官翻",
            "二手": "二手", "99新": "二手", "95新": "二手",
            "准新": "二手",
        }
        return mapping.get(text, text)
    return text


def primary_product(record: dict) -> tuple[dict, int, str]:
    """取主商品（多商品截图评测第 1 个主商品），返回 (商品 dict, 商品数, 警告)。"""
    products = record.get("products")
    if isinstance(products, list) and products:
        product = products[0] if isinstance(products[0], dict) else {}
        return product, len(products), ""
    flat = {
        "brand": record.get("brand"),
        "model": record.get("model"),
        "specs": record.get("specs") or {},
    }
    if flat["brand"] or flat["model"]:
        return flat, 1, ""
    return {}, 1, f"样本 {record.get('id')} 缺少商品字段（products/brand/model）"


def specs_of(product: dict) -> dict:
    specs = product.get("specs")
    if isinstance(specs, dict):
        return specs
    resolved = {}
    for field in SPEC_FIELDS:
        if field in product:
            resolved[field] = product[field]
    return resolved


# ---------------------------------------------------------------------------
# 统计工具
# ---------------------------------------------------------------------------


def rate(numerator: int, denominator: int) -> float | None:
    return round(numerator / denominator, 4) if denominator else None


def wilson_interval(success: int, total: int, z: float = 1.96) -> list[float] | None:
    """二项比例的 Wilson 95% 置信区间。"""
    if total <= 0:
        return None
    p = success / total
    denominator = 1 + z * z / total
    center = (p + z * z / (2 * total)) / denominator
    margin = z * math.sqrt(p * (1 - p) / total + z * z / (4 * total * total)) / denominator
    return [round(max(0.0, center - margin), 4), round(min(1.0, center + margin), 4)]


def percentile(values: list[float], p: float) -> float | None:
    """线性插值分位数。"""
    if not values:
        return None
    ordered = sorted(values)
    if len(ordered) == 1:
        return round(ordered[0], 4)
    position = (len(ordered) - 1) * p
    low = math.floor(position)
    high = math.ceil(position)
    if low == high:
        return round(ordered[low], 4)
    return round(ordered[low] + (ordered[high] - ordered[low]) * (position - low), 4)


def mean(values: list[float]) -> float | None:
    return round(statistics.fmean(values), 4) if values else None


def median(values: list[float]) -> float | None:
    return round(statistics.median(values), 4) if values else None


def pct(value: float | None) -> str:
    return "N/A" if value is None else f"{value * 100:.2f}%"


# ---------------------------------------------------------------------------
# 指标计算
# ---------------------------------------------------------------------------


def evaluate(records: list[tuple[dict, dict | None]], alias: dict) -> tuple[dict, list[str], dict]:
    """核心评测：输入 (金标, 预测) 列表，返回 (metrics, warnings, extras)。"""
    warnings: list[str] = []

    brand_correct = model_correct = joint_correct = 0
    brand_n = model_n = joint_n = 0
    spec_field_stats = {field: {"correct": 0, "n": 0, "errors": []} for field in SPEC_FIELDS}
    spec_all_correct = spec_all_n = 0
    spec_missing = 0

    confidences: list[tuple[float, bool]] = []
    missing_pred = 0
    multi_product = 0
    type_counter: Counter = Counter()
    platform_counter: Counter = Counter()
    brand_pairs: Counter = Counter()
    model_pairs: Counter = Counter()

    estimate_diffs: list[float] = []
    estimate_by_platform: dict[str, list[float]] = defaultdict(list)

    checkout_errors: list[float] = []
    checkout_pairs = 0
    checkout_gold_n = 0
    checkout_missing_pred = 0
    checkout_abs_errors: list[float] = []
    checkout_sq_errors: list[float] = []
    checkout_mape_terms: list[float] = []
    promo_matched = promo_gold_total = promo_pred_total = 0
    promo_samples = promo_complete_samples = 0
    promo_missing_samples = 0
    promo_detail_errors: list[dict] = []

    for label, pred in records:
        sample_id = label.get("id", "?")
        screenshot_type = label.get("screenshot_type") or "unknown"
        platform = label.get("platform") or "unknown"
        type_counter[screenshot_type] += 1
        platform_counter[platform] += 1

        gold_product, gold_count, gold_warning = primary_product(label)
        if gold_warning:
            warnings.append(gold_warning)
        if gold_count > 1:
            multi_product += 1

        if pred is None:
            missing_pred += 1
            pred_product = {}
        else:
            pred_product, _, pred_warning = primary_product(pred)
            if pred_warning:
                warnings.append(f"预测 {sample_id}：{pred_warning}")

        gold_brand = gold_product.get("brand")
        pred_brand = pred_product.get("brand")
        if gold_brand:
            brand_n += 1
            gold_brand_norm = normalize_brand(gold_brand, alias)
            pred_brand_norm = normalize_brand(pred_brand, alias)
            brand_pairs[(gold_brand_norm, pred_brand_norm or "(缺失)")] += 1
            if gold_brand_norm and gold_brand_norm == pred_brand_norm:
                brand_correct += 1

        gold_model = gold_product.get("model")
        pred_model = pred_product.get("model")
        if gold_model:
            model_n += 1
            gold_model_norm = normalize_model(gold_model)
            pred_model_norm = normalize_model(pred_model)
            model_pairs[(gold_model_norm, pred_model_norm or "(缺失)")] += 1
            if gold_model_norm and gold_model_norm == pred_model_norm:
                model_correct += 1

        if gold_brand and gold_model:
            joint_n += 1
            brand_ok = normalize_brand(gold_brand, alias) == normalize_brand(pred_brand, alias)
            model_ok = normalize_model(gold_model) == normalize_model(pred_model)
            if brand_ok and model_ok:
                joint_correct += 1
            # 置信度校准：overall 置信度 vs 品牌+型号联合正确
            confidence = extract_confidence(pred or {})
            if confidence is not None:
                confidences.append((confidence, brand_ok and model_ok))

        # 规格
        gold_specs = specs_of(gold_product)
        pred_specs = specs_of(pred_product)
        spec_fields_present = 0
        spec_fields_correct = 0
        for field in SPEC_FIELDS:
            gold_value = normalize_spec_value(field, gold_specs.get(field))
            pred_value = normalize_spec_value(field, pred_specs.get(field))
            if not gold_value:
                continue
            spec_fields_present += 1
            spec_field_stats[field]["n"] += 1
            if gold_value == pred_value:
                spec_field_stats[field]["correct"] += 1
                spec_fields_correct += 1
            else:
                spec_field_stats[field]["errors"].append(
                    {
                        "id": sample_id,
                        "field": field,
                        "gold": gold_specs.get(field),
                        "pred": pred_specs.get(field),
                    }
                )
        if spec_fields_present:
            spec_all_n += 1
            if spec_fields_correct == spec_fields_present:
                spec_all_correct += 1
        else:
            spec_missing += 1

        # 结算页实付 + 优惠明细
        gold_checkout = label.get("checkout") or {}
        gold_paid = to_number(gold_checkout.get("paid_amount"))
        if gold_paid is not None:
            checkout_gold_n += 1
            pred_checkout = (pred or {}).get("checkout") or {}
            pred_paid = to_number(pred_checkout.get("paid_amount"))
            if pred_paid is None:
                checkout_missing_pred += 1
            else:
                checkout_pairs += 1
                error = pred_paid - gold_paid
                checkout_errors.append(error)
                checkout_abs_errors.append(abs(error))
                checkout_sq_errors.append(error * error)
                if abs(gold_paid) > 1e-9:
                    checkout_mape_terms.append(abs(error) / gold_paid)
                if abs(error) <= 1.0:
                    pass
            gold_promos = gold_checkout.get("promo_lines")
            pred_promos = pred_checkout.get("promo_lines")
            if isinstance(gold_promos, list) and gold_promos:
                if not isinstance(pred_promos, list):
                    promo_missing_samples += 1
                    warnings.append(f"样本 {sample_id} 有金标优惠明细但预测缺少 promo_lines 字段")
                else:
                    promo_samples += 1
                    matched, gold_total, pred_total, unmatched_gold = match_promo_lines(
                        gold_promos, pred_promos
                    )
                    promo_matched += matched
                    promo_gold_total += gold_total
                    promo_pred_total += pred_total
                    if gold_total and matched == gold_total:
                        promo_complete_samples += 1
                    if unmatched_gold:
                        promo_detail_errors.append(
                            {"id": sample_id, "unmatched_gold": unmatched_gold, "pred_lines": pred_promos}
                        )

        # 核价与估算差异（系统估算 vs 人工金标到手价）
        gold_landed = to_number(label.get("landed_price"))
        pred_estimate = to_number((pred or {}).get("estimate_landed"))
        if gold_landed is not None and pred_estimate is not None:
            diff = pred_estimate - gold_landed
            estimate_diffs.append(diff)
            estimate_by_platform[platform].append(diff)

    # 汇总指标
    metrics: dict[str, dict] = {}

    def add_rate_metric(key: str, correct: int, n: int, status: str | None = None) -> None:
        value = rate(correct, n)
        metrics[key] = {
            "value": value,
            "n": n,
            "correct": correct,
            "ci95": wilson_interval(correct, n),
            "status": status or "",
        }

    add_rate_metric("brand_accuracy", brand_correct, brand_n)
    add_rate_metric("model_accuracy", model_correct, model_n)
    add_rate_metric("brand_model_accuracy", joint_correct, joint_n)
    add_rate_metric("spec_all_accuracy", spec_all_correct, spec_all_n)
    add_rate_metric("checkout_paid_accuracy_1", checkout_pairs - len([e for e in checkout_errors if abs(e) > 1.0]), checkout_gold_n)

    # 规格字段级
    spec_fields = {}
    for field, stat in spec_field_stats.items():
        spec_fields[field] = {
            "value": rate(stat["correct"], stat["n"]),
            "n": stat["n"],
            "correct": stat["correct"],
            "ci95": wilson_interval(stat["correct"], stat["n"]),
            "errors": stat["errors"][:10],
        }
    metrics["spec_fields"] = spec_fields

    # 置信度校准
    calibration = calibrate(confidences)
    metrics["confidence_ece"] = {
        "value": calibration["ece"],
        "n": calibration["n"],
        "status": "",
        "note": "overall 置信度 vs 品牌+型号联合正确",
    }

    # 结算页指标
    mae = mean(checkout_abs_errors)
    checkout_metric = {
        "n_gold_with_paid": checkout_gold_n,
        "n_pairs": checkout_pairs,
        "missing_prediction": checkout_missing_pred,
        "accuracy_at_1": metrics["checkout_paid_accuracy_1"]["value"],
        "mae": mae,
        "rmse": round(math.sqrt(statistics.fmean(checkout_sq_errors)), 4) if checkout_sq_errors else None,
        "mape": mean(checkout_mape_terms),
        "mean_error": mean(checkout_errors),
        "errors": [
            {"id": records[i][0].get("id"), "gold": (records[i][0].get("checkout") or {}).get("paid_amount"),
             "pred": ((records[i][1] or {}).get("checkout") or {}).get("paid_amount")}
            for i in range(len(records))
            if to_number(((records[i][1] or {}).get("checkout") or {}).get("paid_amount")) is not None
            and to_number((records[i][0].get("checkout") or {}).get("paid_amount")) is not None
            and abs(
                to_number(((records[i][1] or {}).get("checkout") or {}).get("paid_amount"))
                - to_number((records[i][0].get("checkout") or {}).get("paid_amount"))
            ) > 1.0
        ],
    }
    metrics["checkout_paid_mae"] = {
        "value": mae,
        "n": checkout_pairs,
        "status": "",
    }

    # 优惠明细
    promo_completeness = rate(promo_matched, promo_gold_total)
    promo_precision = rate(promo_matched, promo_pred_total)
    metrics["promo_completeness"] = {
        "value": promo_completeness,
        "n": promo_gold_total,
        "samples": promo_samples,
        "complete_samples": promo_complete_samples,
        "status": "",
        "note": "micro recall：金标优惠行被识别出的比例（类型+金额±1 元匹配）",
    }
    metrics["promo_precision"] = {
        "value": promo_precision,
        "n": promo_pred_total,
        "samples": promo_samples,
        "status": "",
        "note": "预测优惠行中能对上金标的比例",
    }

    # 估算差异分布
    estimate_diff = summarize_diffs(estimate_diffs)
    estimate_diff["by_platform"] = {
        platform: {
            "n": len(diffs),
            "mean": mean(diffs),
            "median": median(diffs),
            "within_5": rate(len([d for d in diffs if abs(d) <= 5]), len(diffs)),
        }
        for platform, diffs in estimate_by_platform.items()
    }
    metrics["estimate_diff_within_5"] = {
        "value": estimate_diff["within_5"],
        "n": estimate_diff["n"],
        "status": "",
    }

    extras = {
        "dataset": {
            "labels": len(records),
            "missing_predictions": missing_pred,
            "multi_product_labels": multi_product,
            "screenshot_types": dict(type_counter),
            "platforms": dict(platform_counter),
            "spec_missing": spec_missing,
            "confidence_available": len(confidences),
        },
        "confusion": {
            "brand_pairs": [
                {"gold": gold, "pred": pred, "count": count}
                for (gold, pred), count in brand_pairs.most_common(20)
            ],
            "model_pairs": [
                {"gold": gold, "pred": pred, "count": count}
                for (gold, pred), count in model_pairs.most_common(20)
            ],
            "spec_errors": [
                error
                for field in SPEC_FIELDS
                for error in spec_field_stats[field]["errors"]
            ],
        },
        "calibration": calibration,
        "checkout": checkout_metric,
        "estimate_diff": estimate_diff,
        "promo": {
            "gold_total": promo_gold_total,
            "pred_total": promo_pred_total,
            "matched": promo_matched,
            "samples": promo_samples,
            "complete_samples": promo_complete_samples,
            "missing_samples": promo_missing_samples,
            "errors": promo_detail_errors[:10],
        },
    }
    return metrics, warnings, extras


def extract_confidence(pred: dict) -> float | None:
    """提取 overall 置信度；兼容数字与 {overall/model/...} 结构。"""
    confidence = pred.get("confidence")
    if isinstance(confidence, (int, float)):
        return clamp_confidence(float(confidence))
    if isinstance(confidence, dict):
        for key in ("overall", "product", "model", "brand"):
            value = confidence.get(key)
            if isinstance(value, (int, float)):
                return clamp_confidence(float(value))
    return None


def clamp_confidence(value: float) -> float | None:
    if math.isnan(value) or math.isinf(value):
        return None
    return max(0.0, min(1.0, value))


def to_number(value) -> float | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        cleaned = value.replace("¥", "").replace("￥", "").replace("元", "").replace(",", "").strip()
        try:
            return float(cleaned)
        except ValueError:
            return None
    return None


def normalize_promo_type(value) -> str:
    text = normalize_text(value)
    return text or "其他"


def match_promo_lines(gold_lines: list, pred_lines: list) -> tuple[int, int, int, list]:
    """金标优惠行与预测优惠行按（类型 + 金额±1 元）一对一匹配。"""
    used = [False] * len(pred_lines)
    matched = 0
    unmatched_gold = []
    for gold in gold_lines:
        gold_type = normalize_promo_type(gold.get("type"))
        gold_amount = to_number(gold.get("amount"))
        found = False
        for index, pred in enumerate(pred_lines):
            if used[index]:
                continue
            if normalize_promo_type(pred.get("type")) != gold_type:
                continue
            pred_amount = to_number(pred.get("amount"))
            if gold_amount is None or pred_amount is None:
                continue
            if abs(gold_amount - pred_amount) <= 1.0:
                used[index] = True
                matched += 1
                found = True
                break
        if not found:
            unmatched_gold.append(gold)
    pred_total = len(pred_lines)
    return matched, len(gold_lines), pred_total, unmatched_gold


def calibrate(pairs: list[tuple[float, bool]], bins: int = 10) -> dict:
    """置信度校准：ECE、Brier、可靠性分桶。"""
    if not pairs:
        return {"n": 0, "ece": None, "brier": None, "bins": []}
    bucket_total = defaultdict(int)
    bucket_conf = defaultdict(float)
    bucket_correct = defaultdict(int)
    brier = 0.0
    for confidence, correct in pairs:
        index = min(bins - 1, int(confidence * bins))
        bucket_total[index] += 1
        bucket_conf[index] += confidence
        bucket_correct[index] += 1 if correct else 0
        brier += (confidence - (1.0 if correct else 0.0)) ** 2
    ece = 0.0
    details = []
    for index in range(bins):
        total = bucket_total[index]
        if not total:
            continue
        average_confidence = bucket_conf[index] / total
        accuracy = bucket_correct[index] / total
        gap = abs(accuracy - average_confidence)
        ece += gap * total / len(pairs)
        details.append(
            {
                "bin": f"{index / bins:.1f}-{(index + 1) / bins:.1f}",
                "n": total,
                "avg_confidence": round(average_confidence, 4),
                "accuracy": round(accuracy, 4),
                "gap": round(gap, 4),
            }
        )
    return {
        "n": len(pairs),
        "ece": round(ece, 4),
        "brier": round(brier / len(pairs), 4),
        "bins": details,
    }


def summarize_diffs(diffs: list[float]) -> dict:
    """估算 vs 金标差异：分桶 + 统计量。"""
    buckets = [
        ("≤ -100", lambda d: d <= -100),
        ("-100 ~ -20", lambda d: -100 < d <= -20),
        ("-20 ~ -5", lambda d: -20 < d <= -5),
        ("-5 ~ -1", lambda d: -5 < d <= -1),
        ("-1 ~ 1", lambda d: -1 <= d <= 1),
        ("1 ~ 5", lambda d: 1 < d <= 5),
        ("5 ~ 20", lambda d: 5 < d <= 20),
        ("20 ~ 100", lambda d: 20 < d <= 100),
        ("> 100", lambda d: d > 100),
    ]
    bucket_rows = []
    for label, predicate in buckets:
        count = len([d for d in diffs if predicate(d)])
        bucket_rows.append({"range": label, "count": count, "ratio": rate(count, len(diffs))})
    absolute = [abs(d) for d in diffs]
    return {
        "n": len(diffs),
        "mean": mean(diffs),
        "median": median(diffs),
        "mean_abs": mean(absolute),
        "median_abs": median(absolute),
        "p90_abs": percentile(absolute, 0.90),
        "within_1": rate(len([d for d in diffs if abs(d) <= 1]), len(diffs)),
        "within_5": rate(len([d for d in diffs if abs(d) <= 5]), len(diffs)),
        "buckets": bucket_rows,
    }


def evaluate_thresholds(metrics: dict, min_samples: int, reliable_samples: int) -> dict:
    """按门槛配置判定 PASS / FAIL / INSUFFICIENT / SKIP。"""
    results = {}
    counts = {"pass": 0, "fail": 0, "insufficient": 0, "skip": 0}
    for key, config in THRESHOLDS.items():
        metric = metrics.get(key) or {}
        value = metric.get("value")
        n = metric.get("n") or 0
        if value is None or n == 0:
            status = "SKIP"
        elif n < min_samples:
            status = "SKIP"
        elif n < reliable_samples:
            status = "INSUFFICIENT"
        else:
            if config["compare"] == "gte":
                status = "PASS" if value >= config["value"] else "FAIL"
            else:
                status = "PASS" if value <= config["value"] else "FAIL"
        metric["status"] = status
        metric["threshold"] = config["value"]
        metric["compare"] = config["compare"]
        metric["source"] = config["source"]
        results[key] = metric
        counts[{"PASS": "pass", "FAIL": "fail", "INSUFFICIENT": "insufficient", "SKIP": "skip"}[status]] += 1
    if counts["fail"]:
        verdict = "FAIL"
    elif counts["pass"]:
        verdict = "PASS_PARTIAL" if counts["insufficient"] or counts["skip"] else "PASS"
    elif counts["insufficient"]:
        verdict = "INSUFFICIENT"
    else:
        verdict = "NO_DATA"
    return {"verdict": verdict, "counts": counts, "details": results}


# ---------------------------------------------------------------------------
# 报告输出
# ---------------------------------------------------------------------------


def metric_value_text(key: str, metric: dict) -> str:
    value = metric.get("value")
    if value is None:
        return "N/A"
    if key in ("confidence_ece",):
        return f"{value:.4f}"
    if key == "checkout_paid_mae":
        return f"{value:.2f} 元"
    if key == "estimate_diff_within_5":
        return pct(value)
    return pct(value)


def threshold_text(config: dict) -> str:
    symbol = "≥" if config["compare"] == "gte" else "≤"
    value = config["value"]
    if config["compare"] == "lte" and value <= 1:
        return f"{symbol}{value}"
    if config["compare"] == "lte" and value > 1:
        return f"{symbol}{value:.2f}".rstrip("0").rstrip(".")
    return f"{symbol}{value * 100:.0f}%"


def status_text(status: str) -> str:
    return {
        "PASS": "✅ PASS",
        "FAIL": "❌ FAIL",
        "INSUFFICIENT": "⚠️ 样本不足",
        "SKIP": "— SKIP",
    }.get(status, status)


def build_markdown(report: dict) -> str:
    data = report["dataset"]
    metrics = report["metrics"]
    evaluation = report["evaluation"]
    lines: list[str] = []

    lines.append("# 截图识别评测报告（自动生成）")
    lines.append("")
    lines.append("| 项目 | 内容 |")
    lines.append("| --- | --- |")
    lines.append(f"| 生成时间 | {report['generated_at']} |")
    lines.append(f"| 预测文件 | `{report['paths']['pred']}` |")
    lines.append(f"| 金标文件 | `{report['paths']['labels']}` |")
    lines.append(f"| 脚本版本 | eval_screenshots.py v{METRIC_VERSION} |")
    lines.append(f"| 综合判定 | **{evaluation['verdict']}** |")
    lines.append(f"| 数据性质 | {'合成种子数据（不用于真实结论）' if data.get('synthetic') else '真实/待确认数据'} |")
    lines.append("")
    lines.append("## 1. 数据概况")
    lines.append("")
    lines.append("| 项 | 值 |")
    lines.append("| --- | --- |")
    lines.append(f"| 金标样本 | {data['labels']} |")
    lines.append(f"| 可匹配预测 | {data['labels'] - data['missing_predictions']} |")
    lines.append(f"| 缺预测样本 | {data['missing_predictions']} |")
    lines.append(f"| 多商品截图 | {data['multi_product_labels']}（仅评测主商品） |")
    lines.append(f"| 截图类型分布 | {json.dumps(data['screenshot_types'], ensure_ascii=False)} |")
    lines.append(f"| 平台分布 | {json.dumps(data['platforms'], ensure_ascii=False)} |")
    lines.append(f"| 提供置信度的样本 | {data['confidence_available']} |")
    lines.append("")
    lines.append("## 2. 核心指标")
    lines.append("")
    lines.append("| 指标 | 定义 | 值 | 样本 | 门槛 | 状态 | 来源 |")
    lines.append("| --- | --- | --- | --- | --- | --- | --- |")
    definitions = {
        "brand_accuracy": "品牌归一化后完全一致",
        "model_accuracy": "型号归一化后完全一致",
        "brand_model_accuracy": "品牌与型号同时一致",
        "spec_all_accuracy": "容量/颜色/版本/成色全部一致",
        "confidence_ece": "置信度校准误差 ECE",
        "checkout_paid_accuracy_1": "结算页实付金额误差 ≤1 元",
        "checkout_paid_mae": "结算页实付金额平均绝对误差",
        "promo_completeness": "金标优惠行被识别比例",
        "estimate_diff_within_5": "估算到手价与金标差 ≤5 元比例",
    }
    for key, config in THRESHOLDS.items():
        metric = metrics.get(key) or {}
        lines.append(
            f"| {key} | {definitions.get(key, '')} | {metric_value_text(key, metric)} | "
            f"{metric.get('n', 0)} | {threshold_text(config)} | {status_text(metric.get('status', 'SKIP'))} | {config['source']} |"
        )
    lines.append("")
    lines.append("> 样本量 < 30 时判定为「样本不足」，只报告数值、不下通过结论；样本量 < 5 时不计该指标。")
    lines.append("")

    lines.append("## 3. 规格字段准确率")
    lines.append("")
    lines.append("| 字段 | 准确率 | 样本 | 95% CI | 错误示例 |")
    lines.append("| --- | --- | --- | --- | --- |")
    for field in SPEC_FIELDS:
        stat = metrics.get("spec_fields", {}).get(field, {})
        errors = stat.get("errors") or []
        example = "；".join(
            f"{error['id']}: 金标={error['gold']} / 预测={error['pred']}" for error in errors[:3]
        ) or "—"
        ci = stat.get("ci95")
        ci_text = f"[{ci[0]:.2f}, {ci[1]:.2f}]" if ci else "—"
        lines.append(f"| {field} | {pct(stat.get('value'))} | {stat.get('n', 0)} | {ci_text} | {example} |")
    lines.append("")

    lines.append("## 4. 置信度校准")
    lines.append("")
    calibration = report["calibration"]
    if calibration.get("n"):
        lines.append(f"- 样本数：{calibration['n']}；ECE = **{calibration['ece']:.4f}**；Brier = {calibration['brier']:.4f}")
        lines.append("")
        lines.append("| 置信度区间 | 样本 | 平均置信度 | 实际准确率 | 偏差 |")
        lines.append("| --- | --- | --- | --- | --- |")
        for row in calibration["bins"]:
            lines.append(
                f"| {row['bin']} | {row['n']} | {row['avg_confidence']:.4f} | {row['accuracy']:.4f} | {row['gap']:.4f} |"
            )
    else:
        lines.append("- 无可用置信度数据，跳过校准分析。")
    lines.append("")

    lines.append("## 5. 结算页实付金额与优惠明细")
    lines.append("")
    checkout = report["checkout"]
    lines.append("| 项 | 值 |")
    lines.append("| --- | --- |")
    lines.append(f"| 金标含实付金额样本 | {checkout['n_gold_with_paid']} |")
    lines.append(f"| 可计算误差样本 | {checkout['n_pairs']} |")
    lines.append(f"| 预测缺失实付 | {checkout['missing_prediction']} |")
    lines.append(f"| 误差 ≤1 元准确率 | {pct(checkout['accuracy_at_1'])} |")
    mae_text = f"{checkout['mae']:.2f}" if checkout["mae"] is not None else "N/A"
    mean_error_text = (
        f"{checkout['mean_error']:.2f}" if checkout["mean_error"] is not None else "N/A"
    )
    mape_text = f"{checkout['mape'] * 100:.2f}%" if checkout["mape"] is not None else "N/A"
    lines.append(f"| MAE | {mae_text} 元 |")
    lines.append(f"| MAPE | {mape_text} |")
    lines.append(f"| 平均误差（带方向） | {mean_error_text} 元 |")
    lines.append("")
    if checkout["errors"]:
        lines.append("误差 >1 元样本：")
        lines.append("")
        lines.append("| 样本 | 金标实付 | 预测实付 |")
        lines.append("| --- | --- | --- |")
        for error in checkout["errors"]:
            lines.append(f"| {error['id']} | {error['gold']} | {error['pred']} |")
        lines.append("")
    promo = report["promo"]
    lines.append("优惠明细：")
    lines.append("")
    lines.append("| 项 | 值 |")
    lines.append("| --- | --- |")
    lines.append(f"| 金标优惠行总数 | {promo['gold_total']} |")
    lines.append(f"| 预测优惠行总数 | {promo['pred_total']} |")
    lines.append(f"| 匹配成功行数 | {promo['matched']} |")
    lines.append(f"| 完整率（micro recall） | {pct(metrics['promo_completeness']['value'])} |")
    lines.append(f"| 精确率 | {pct(metrics['promo_precision']['value'])} |")
    lines.append(f"| 含优惠明细的样本 | {promo['samples']} |")
    lines.append(f"| 明细完整样本 | {promo['complete_samples']} |")
    if promo["errors"]:
        lines.append("")
        lines.append("未匹配的金标优惠行：")
        lines.append("")
        for error in promo["errors"]:
            missing = "、".join(
                f"{line.get('type')} {line.get('amount')}" for line in error["unmatched_gold"]
            )
            lines.append(f"- {error['id']}：{missing}")
    lines.append("")

    lines.append("## 6. 核价与估算差异分布")
    lines.append("")
    diff = report["estimate_diff"]
    if diff["n"]:
        lines.append(
            f"- 样本数：{diff['n']}；均值 {diff['mean']} 元；中位数 {diff['median']} 元；"
            f"平均绝对差 {diff['mean_abs']} 元；绝对差 P90 {diff['p90_abs']} 元"
        )
        lines.append(f"- 绝对差 ≤1 元：{pct(diff['within_1'])}；≤5 元：{pct(diff['within_5'])}")
        lines.append("")
        lines.append("| 差异区间（估算 − 金标） | 样本数 | 占比 |")
        lines.append("| --- | --- | --- |")
        for bucket in diff["buckets"]:
            lines.append(f"| {bucket['range']} | {bucket['count']} | {pct(bucket['ratio'])} |")
        if diff["by_platform"]:
            lines.append("")
            lines.append("| 平台 | 样本 | 均值差 | 中位数差 | ≤5 元比例 |")
            lines.append("| --- | --- | --- | --- | --- |")
            for platform, stat in diff["by_platform"].items():
                lines.append(
                    f"| {platform} | {stat['n']} | {stat['mean']} | {stat['median']} | {pct(stat['within_5'])} |"
                )
    else:
        lines.append("- 无可匹配的「估算到手价 vs 金标到手价」样本，跳过差异分析。")
    lines.append("")

    lines.append("## 7. 混淆与错误分析")
    lines.append("")
    brand_pairs = [pair for pair in report["confusion"]["brand_pairs"] if pair["gold"] != pair["pred"]]
    if brand_pairs:
        lines.append("品牌混淆（不一致对）：")
        lines.append("")
        lines.append("| 金标品牌 | 预测品牌 | 数量 |")
        lines.append("| --- | --- | --- |")
        for pair in brand_pairs:
            lines.append(f"| {pair['gold']} | {pair['pred']} | {pair['count']} |")
    else:
        lines.append("- 品牌无误判。")
    lines.append("")
    model_pairs = [pair for pair in report["confusion"]["model_pairs"] if pair["gold"] != pair["pred"]]
    if model_pairs:
        lines.append("型号错误对（Top）：")
        lines.append("")
        lines.append("| 金标型号 | 预测型号 | 数量 |")
        lines.append("| --- | --- | --- |")
        for pair in model_pairs[:5]:
            lines.append(f"| {pair['gold']} | {pair['pred']} | {pair['count']} |")
    else:
        lines.append("- 型号无误判。")
    lines.append("")

    lines.append("## 8. 警告与数据质量")
    lines.append("")
    if report["warnings"]:
        for warning in report["warnings"]:
            lines.append(f"- {warning}")
    else:
        lines.append("- 无警告。")
    lines.append("")

    lines.append("## 9. 结论与下一步")
    lines.append("")
    if data.get("synthetic"):
        lines.append(
            "> 本报告基于**合成种子数据**，仅验证评测脚本链路与报告口径，**不能作为 Gate 0 - G4 的通过证据**。"
        )
        lines.append("")
    lines.append(f"- 综合判定：**{evaluation['verdict']}**（PASS {evaluation['counts']['pass']} / "
                 f"FAIL {evaluation['counts']['fail']} / 样本不足 {evaluation['counts']['insufficient']} / "
                 f"SKIP {evaluation['counts']['skip']}）")
    if evaluation["verdict"] == "INSUFFICIENT":
        lines.append("- 结论：样本量不足（<30），不做通过/不通过判定；需在真实 500 张测试集上重跑。")
    if evaluation["counts"]["fail"]:
        failed = [key for key, metric in evaluation["details"].items() if metric["status"] == "FAIL"]
        lines.append(f"- 未达标指标：{', '.join(failed)}；需分析 badcase 并回归。")
    lines.append("- 下一步：真实 500 张测试集 → 双人复核 → 本脚本全量评测 → 报告归档并更新 PRD 07 指标。")
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append("> 主要准确率类指标附 95% Wilson 置信区间（见 JSON `metrics.*.ci95`）；门槛来源见 §2 表。")
    lines.append("")
    return "\n".join(lines)


def build_report(
    metrics: dict,
    warnings: list[str],
    extras: dict,
    evaluation: dict,
    paths: dict,
    synthetic: bool,
    args,
) -> dict:
    return {
        "report_type": "screenshot_eval",
        "report_version": METRIC_VERSION,
        "generated_at": now_text(),
        "python_version": sys.version.split()[0],
        "paths": paths,
        "args": {
            "min_samples": args.min_samples,
            "reliable_samples": args.reliable_samples,
        },
        "dataset": {**extras["dataset"], "synthetic": synthetic},
        "metrics": metrics,
        "calibration": extras["calibration"],
        "confusion": extras["confusion"],
        "checkout": extras["checkout"],
        "promo": extras["promo"],
        "estimate_diff": extras["estimate_diff"],
        "warnings": warnings,
        "evaluation": evaluation,
        "thresholds": THRESHOLDS,
        "metric_definitions": {
            "brand_accuracy": "品牌归一化（NFKC/别名/去空白）后完全一致",
            "model_accuracy": "型号归一化后完全一致",
            "brand_model_accuracy": "品牌与型号同时一致（Gate 0 - G4 主指标）",
            "spec_all_accuracy": "容量/颜色/版本/成色全部一致（金标提供的字段）",
            "confidence_ece": "10 分桶期望校准误差，overall 置信度 vs 品牌+型号联合正确",
            "checkout_paid_accuracy_1": "结算页实付金额误差 ≤1 元占比（缺预测按错误计）",
            "checkout_paid_mae": "有预测样本的平均绝对误差",
            "promo_completeness": "金标优惠行被识别比例（类型 + 金额 ±1 元一对一匹配）",
            "estimate_diff_within_5": "系统估算到手价与人工金标到手价差 ≤5 元比例",
        },
        "sample_note": "样本量 <30 时标记 INSUFFICIENT，不下通过/不通过结论；合成种子数据不用于 Gate 0 结论。",
    }


def print_terminal(report: dict) -> None:
    data = report["dataset"]
    evaluation = report["evaluation"]
    metrics = report["metrics"]
    print("=" * 92)
    print("截图识别评测（Phase 0 / Gate 0 - G4）")
    print("=" * 92)
    print(f"时间: {report['generated_at']}")
    print(f"金标: {data['labels']}    缺预测: {data['missing_predictions']}    "
          f"合成数据: {'是（仅链路验证）' if data.get('synthetic') else '否'}")
    print(f"截图类型: {json.dumps(data['screenshot_types'], ensure_ascii=False)}")
    print("")
    print(f"{'指标':<26}{'值':<14}{'样本':<6}{'门槛':<10}{'状态'}")
    print("-" * 92)
    for key, config in THRESHOLDS.items():
        metric = metrics.get(key) or {}
        print(
            f"{key:<26}{metric_value_text(key, metric):<14}"
            f"{metric.get('n', 0):<6}{threshold_text(config):<10}"
            f"{status_text(metric.get('status', 'SKIP'))}"
        )
    print("-" * 92)
    print(f"综合判定: {evaluation['verdict']}   "
          f"(PASS {evaluation['counts']['pass']} / FAIL {evaluation['counts']['fail']} / "
          f"样本不足 {evaluation['counts']['insufficient']} / SKIP {evaluation['counts']['skip']})")
    print(f"置信度: n={report['calibration']['n']}  ECE={report['calibration']['ece']}  "
          f"Brier={report['calibration']['brier']}")
    checkout = report["checkout"]
    print(f"结算页: n={checkout['n_gold_with_paid']}  实付≤1元={pct(checkout['accuracy_at_1'])}  "
          f"MAE={checkout['mae']}")
    print(f"优惠明细完整率: {pct(metrics['promo_completeness']['value'])}  "
          f"估算差异≤5元: {pct(metrics['estimate_diff_within_5']['value'])}")
    if report["warnings"]:
        print("")
        print(f"警告 {len(report['warnings'])} 条：")
        for warning in report["warnings"][:8]:
            print(f"  - {warning}")
        if len(report["warnings"]) > 8:
            print(f"  ...（完整列表见报告 JSON）")
    print("")


def write_outputs(report: dict, markdown: str, out_dir: Path) -> tuple[Path, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = now_cn().strftime("%Y%m%d-%H%M%S")
    json_path = out_dir / f"{REPORT_PREFIX}_{stamp}.json"
    md_path = out_dir / f"{REPORT_PREFIX}_{stamp}.md"
    json_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    md_path.write_text(markdown + "\n", encoding="utf-8")
    return json_path, md_path


# ---------------------------------------------------------------------------
# 主流程
# ---------------------------------------------------------------------------


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="eval_screenshots.py",
        description="截图识别评测（品牌/型号/规格/置信度校准/结算页实付/优惠明细/核价差异）",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "示例:\n"
            "  cd phase0 && python3 scripts/eval_screenshots.py\n"
            "  python3 scripts/eval_screenshots.py --pred 03-截图识别/pred_labels.jsonl "
            "--labels 03-截图识别/seed_labels.jsonl\n\n"
            "退出码: 0 报告生成且无门槛 FAIL / 1 有门槛 FAIL / 2 输入错误 / 3 数据不足"
        ),
    )
    parser.add_argument("--pred", type=Path, default=DEFAULT_PRED, help="predictions.jsonl 路径")
    parser.add_argument("--labels", type=Path, default=DEFAULT_LABELS, help="labels.jsonl 路径")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR, help="报告输出目录")
    parser.add_argument("--min-samples", type=int, default=5, help="低于该样本量不计指标（默认 5）")
    parser.add_argument(
        "--reliable-samples",
        type=int,
        default=30,
        help="低于该样本量标记 INSUFFICIENT、不判定通过/不通过（默认 30）",
    )
    parser.add_argument("--no-save", action="store_true", help="只打印，不写报告文件")
    parser.add_argument("--version", action="version", version=f"eval_screenshots.py v{METRIC_VERSION} (Phase 0)")
    return parser


def main(argv=None) -> int:
    args = build_parser().parse_args(argv)

    if args.min_samples <= 0 or args.reliable_samples < args.min_samples:
        print("参数错误：需满足 1 ≤ min-samples ≤ reliable-samples", file=sys.stderr)
        return EXIT_INPUT_ERROR

    try:
        label_records, label_warnings = load_jsonl(args.labels)
        pred_records, pred_warnings = load_jsonl(args.pred)
    except FileNotFoundError as exc:
        print(f"输入错误：{exc}", file=sys.stderr)
        return EXIT_INPUT_ERROR

    warnings = label_warnings + pred_warnings

    if not label_records:
        print(f"输入错误：金标文件没有有效样本：{args.labels}", file=sys.stderr)
        print("提示：先按 03-截图识别/01-测试集采集与标注规范.md 采集标注；"
              "链路自检可用 seed_labels.jsonl。", file=sys.stderr)
        return EXIT_INPUT_ERROR

    # 按 id join（重复 id 保留第一条并告警）
    labels_by_id: dict[str, dict] = {}
    for label in label_records:
        sample_id = label["id"]
        if sample_id in labels_by_id:
            warnings.append(f"金标 id 重复：{sample_id}（保留第一条）")
            continue
        labels_by_id[sample_id] = label
    preds_by_id: dict[str, dict] = {}
    for pred in pred_records:
        sample_id = pred["id"]
        if sample_id in preds_by_id:
            warnings.append(f"预测 id 重复：{sample_id}（保留第一条）")
            continue
        preds_by_id[sample_id] = pred

    missing = [sample_id for sample_id in labels_by_id if sample_id not in preds_by_id]
    extra = [sample_id for sample_id in preds_by_id if sample_id not in labels_by_id]
    if missing:
        warnings.append(f"{len(missing)} 个金标样本没有对应预测（按错误计）：{', '.join(missing[:10])}")
    if extra:
        warnings.append(f"{len(extra)} 个预测没有对应金标（已忽略）：{', '.join(extra[:10])}")

    records = [(labels_by_id[sample_id], preds_by_id.get(sample_id)) for sample_id in labels_by_id]
    if not records:
        print("输入错误：没有可匹配的样本。", file=sys.stderr)
        return EXIT_INPUT_ERROR

    synthetic = any(bool(record.get("synthetic")) for record in label_records)
    if synthetic:
        warnings.insert(0, "数据含 synthetic=true 的合成种子样例：仅用于验证脚本链路，不得作为 Gate 0 结论。")

    metrics, metric_warnings, extras = evaluate(records, BUILTIN_BRAND_ALIASES)
    warnings.extend(metric_warnings)
    evaluation = evaluate_thresholds(metrics, args.min_samples, args.reliable_samples)

    report = build_report(
        metrics,
        warnings,
        extras,
        evaluation,
        {"pred": str(args.pred), "labels": str(args.labels)},
        synthetic,
        args,
    )
    markdown = build_markdown(report)
    print_terminal(report)

    if not args.no_save:
        json_path, md_path = write_outputs(report, markdown, args.out_dir)
        print(f"报告已保存:\n  Markdown: {md_path}\n  JSON    : {json_path}")
    else:
        print("--no-save：未写报告文件")

    if evaluation["verdict"] == "FAIL":
        return EXIT_FAIL
    if evaluation["verdict"] in ("INSUFFICIENT", "NO_DATA"):
        return EXIT_INSUFFICIENT
    return EXIT_OK


if __name__ == "__main__":
    sys.exit(main())
