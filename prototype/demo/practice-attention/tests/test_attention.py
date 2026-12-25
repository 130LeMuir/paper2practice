"""Reference tests for practice-attention.

Run from the kit root:
    python -m unittest discover -s tests -v
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.attention import scaled_dot_product_attention, softmax_rows  # noqa: E402


class TestScaledDotProductAttention(unittest.TestCase):
    def test_hand_computed_example(self) -> None:
        """A1：与 §6 的手算例子在 1e-8 内吻合。"""
        q = np.array([[1.0, 0.0], [0.0, 1.0]])
        k = np.array([[1.0, 0.0], [0.0, 1.0]])
        v = np.array([[1.0, 2.0], [3.0, 4.0]])

        out, weights = scaled_dot_product_attention(q, k, v)

        expected_weights = np.array(
            [
                [0.6697615493266569, 0.3302384506733431],
                [0.3302384506733431, 0.6697615493266569],
            ]
        )
        expected_out = np.array(
            [
                [1.6604769013466862, 2.6604769013466862],
                [2.3395230986533138, 3.3395230986533138],
            ]
        )
        np.testing.assert_allclose(weights, expected_weights, atol=1e-8)
        np.testing.assert_allclose(out, expected_out, atol=1e-8)

    def test_rows_sum_to_one(self) -> None:
        """A2：形状正确、权重非负、每一行和为 1。"""
        rng = np.random.default_rng(0)
        q = rng.normal(size=(4, 3))
        k = rng.normal(size=(5, 3))
        v = rng.normal(size=(5, 2))

        out, weights = scaled_dot_product_attention(q, k, v)

        self.assertEqual(out.shape, (4, 2))
        self.assertEqual(weights.shape, (4, 5))
        self.assertTrue(np.all(weights >= 0.0))
        self.assertTrue(np.all(np.isfinite(out)))
        np.testing.assert_allclose(weights.sum(axis=1), np.ones(4), atol=1e-12)

    def test_scaling_changes_weights(self) -> None:
        """A3：除以 √d_k 后分布更平缓；与公式的直接计算一致。"""
        q = np.array([[2.0, 0.0]])
        k = np.array([[1.0, 0.0], [0.0, 1.0]])
        v = np.eye(2)

        _, scaled_weights = scaled_dot_product_attention(q, k, v)

        raw = q @ k.T
        unscaled = np.exp(raw - raw.max(axis=1, keepdims=True))
        unscaled = unscaled / unscaled.sum(axis=1, keepdims=True)

        self.assertLess(scaled_weights[0, 0], unscaled[0, 0])
        self.assertAlmostEqual(float(scaled_weights[0, 0]), 0.80442968, places=8)
        np.testing.assert_allclose(scaled_weights.sum(axis=1), [1.0], atol=1e-12)

    def test_large_logits_stay_finite(self) -> None:
        """A4：减去行最大值后，大 logits 也不会产生 inf / nan。"""
        q = np.array([[1000.0, 0.0]])
        k = np.array([[1000.0, 0.0], [0.0, 1.0]])
        v = np.array([[1.0, 0.0], [0.0, 1.0]])

        out, weights = scaled_dot_product_attention(q, k, v)

        self.assertTrue(np.all(np.isfinite(out)))
        self.assertTrue(np.all(np.isfinite(weights)))
        np.testing.assert_allclose(weights, [[1.0, 0.0]], atol=1e-12)
        np.testing.assert_allclose(out, [[1.0, 0.0]], atol=1e-12)

    def test_rejects_bad_shapes(self) -> None:
        """A5：不合法形状与 d_k=0 都应抛出 ValueError。"""
        bad_inputs = [
            (np.ones(3), np.ones((2, 3)), np.ones((2, 3))),
            (np.ones((2, 3)), np.ones((2, 4)), np.ones((2, 4))),
            (np.ones((2, 3)), np.ones((3, 3)), np.ones((2, 3))),
            (np.ones((2, 0)), np.ones((2, 0)), np.ones((2, 1))),
            (np.ones((0, 2)), np.ones((2, 2)), np.ones((2, 2))),
            (np.ones((2, 2)), np.ones((0, 2)), np.ones((0, 2))),
        ]
        for q, k, v in bad_inputs:
            with self.subTest(q=q.shape, k=k.shape, v=v.shape):
                with self.assertRaises(ValueError):
                    scaled_dot_product_attention(q, k, v)

    def test_accepts_lists_and_does_not_mutate(self) -> None:
        """A6：接受 list 输入并返回 float64；不修改输入数组。"""
        q = [[1, 0], [0, 1]]
        k = [[1, 0], [0, 1]]
        v = [[1, 2], [3, 4]]

        out, weights = scaled_dot_product_attention(q, k, v)

        self.assertEqual(out.dtype, np.float64)
        self.assertEqual(weights.dtype, np.float64)
        self.assertEqual(q, [[1, 0], [0, 1]])
        self.assertEqual(k, [[1, 0], [0, 1]])
        self.assertEqual(v, [[1, 2], [3, 4]])

        q_arr = np.array([[1.0, 0.0], [0.0, 1.0]])
        q_before = q_arr.copy()
        scaled_dot_product_attention(q_arr, q_arr.copy(), np.eye(2))
        np.testing.assert_array_equal(q_arr, q_before)

    def test_uniform_when_scores_tie(self) -> None:
        """A7：全零查询得到均匀权重；输出等于 V 的行均值。"""
        q = np.zeros((2, 3))
        k = np.arange(12, dtype=float).reshape(4, 3)
        v = np.arange(8, dtype=float).reshape(4, 2)

        out, weights = scaled_dot_product_attention(q, k, v)

        np.testing.assert_allclose(weights, np.full((2, 4), 0.25), atol=1e-12)
        expected = np.tile(v.mean(axis=0), (2, 1))
        np.testing.assert_allclose(out, expected, atol=1e-12)

    def test_softmax_rows_known_values(self) -> None:
        """softmax_rows 的逐行性质：每行独立、等分与已知值。"""
        logits = np.array([[0.0, 0.0], [1.0, 1.0]])
        np.testing.assert_allclose(
            softmax_rows(logits), np.full((2, 2), 0.5), atol=1e-12
        )

        single = softmax_rows(np.array([[1.0, 0.0]]))
        expected = np.exp([1.0, 0.0]) / np.exp([1.0, 0.0]).sum()
        np.testing.assert_allclose(single[0], expected, atol=1e-12)


if __name__ == "__main__":
    unittest.main(verbosity=2)
