"""Tests for the three exercise levels.

check.py sets P2P_IMPL_DIR to exercises/starter or exercises/answers.
Run directly only if you know which implementation to test.
"""

from __future__ import annotations

import importlib.util
import os
import sys
import unittest
from pathlib import Path

import numpy as np

KIT = Path(__file__).resolve().parents[2]
if str(KIT) not in sys.path:
    sys.path.insert(0, str(KIT))

_IMPL_ENV = os.environ.get("P2P_IMPL_DIR")
IMPL_DIR = Path(_IMPL_ENV) if _IMPL_ENV else KIT / "exercises" / "starter"
if not IMPL_DIR.is_absolute():
    IMPL_DIR = KIT / IMPL_DIR


def _load_impl(level: int):
    path = IMPL_DIR / f"level{level}.py"
    spec = importlib.util.spec_from_file_location(f"p2p_exercise_level{level}", path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"无法加载 {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class CoreContract:
    """Shared checks for L1 (fill-in) and L2 (from scratch)."""

    level = 0

    @classmethod
    def setUpClass(cls):
        cls.mod = _load_impl(cls.level)

    def test_hand_computed_example(self):
        q = np.array([[1.0, 0.0], [0.0, 1.0]])
        k = np.array([[1.0, 0.0], [0.0, 1.0]])
        v = np.array([[1.0, 2.0], [3.0, 4.0]])
        out, weights = self.mod.scaled_dot_product_attention(q, k, v)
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

    def test_rows_sum_to_one(self):
        rng = np.random.default_rng(0)
        q = rng.normal(size=(4, 3))
        k = rng.normal(size=(5, 3))
        v = rng.normal(size=(5, 2))
        out, weights = self.mod.scaled_dot_product_attention(q, k, v)
        self.assertEqual(out.shape, (4, 2))
        self.assertEqual(weights.shape, (4, 5))
        self.assertTrue(np.all(weights >= 0.0))
        self.assertTrue(np.all(np.isfinite(out)))
        np.testing.assert_allclose(weights.sum(axis=1), np.ones(4), atol=1e-12)

    def test_scaling_changes_weights(self):
        q = np.array([[2.0, 0.0]])
        k = np.array([[1.0, 0.0], [0.0, 1.0]])
        v = np.eye(2)
        _, scaled_weights = self.mod.scaled_dot_product_attention(q, k, v)

        raw = q @ k.T
        unscaled = np.exp(raw - raw.max(axis=1, keepdims=True))
        unscaled = unscaled / unscaled.sum(axis=1, keepdims=True)

        self.assertLess(scaled_weights[0, 0], unscaled[0, 0])
        self.assertAlmostEqual(float(scaled_weights[0, 0]), 0.80442968, places=8)

    def test_large_logits_stay_finite(self):
        q = np.array([[1000.0, 0.0]])
        k = np.array([[1000.0, 0.0], [0.0, 1.0]])
        v = np.array([[1.0, 0.0], [0.0, 1.0]])
        out, weights = self.mod.scaled_dot_product_attention(q, k, v)
        self.assertTrue(np.all(np.isfinite(out)))
        self.assertTrue(np.all(np.isfinite(weights)))
        np.testing.assert_allclose(weights, [[1.0, 0.0]], atol=1e-12)

    def test_rejects_bad_shapes(self):
        bad_inputs = [
            (np.ones(3), np.ones((2, 3)), np.ones((2, 3))),
            (np.ones((2, 3)), np.ones((2, 4)), np.ones((2, 4))),
            (np.ones((2, 3)), np.ones((3, 3)), np.ones((2, 3))),
            (np.ones((2, 0)), np.ones((2, 0)), np.ones((2, 1))),
            (np.ones((0, 2)), np.ones((2, 2)), np.ones((2, 2))),
        ]
        for q, k, v in bad_inputs:
            with self.subTest(q=q.shape, k=k.shape, v=v.shape):
                with self.assertRaises(ValueError):
                    self.mod.scaled_dot_product_attention(q, k, v)

    def test_accepts_lists_and_does_not_mutate(self):
        q = [[1, 0], [0, 1]]
        k = [[1, 0], [0, 1]]
        v = [[1, 2], [3, 4]]
        out, weights = self.mod.scaled_dot_product_attention(q, k, v)
        self.assertEqual(out.dtype, np.float64)
        self.assertEqual(weights.dtype, np.float64)
        self.assertEqual(q, [[1, 0], [0, 1]])
        self.assertEqual(k, [[1, 0], [0, 1]])
        self.assertEqual(v, [[1, 2], [3, 4]])

    def test_uniform_when_scores_tie(self):
        q = np.zeros((2, 3))
        k = np.arange(12, dtype=float).reshape(4, 3)
        v = np.arange(8, dtype=float).reshape(4, 2)
        out, weights = self.mod.scaled_dot_product_attention(q, k, v)
        np.testing.assert_allclose(weights, np.full((2, 4), 0.25), atol=1e-12)
        np.testing.assert_allclose(out, np.tile(v.mean(axis=0), (2, 1)), atol=1e-12)

    def test_softmax_rows_known_values(self):
        logits = np.array([[0.0, 0.0], [1.0, 1.0]])
        np.testing.assert_allclose(
            self.mod.softmax_rows(logits), np.full((2, 2), 0.5), atol=1e-12
        )
        single = self.mod.softmax_rows(np.array([[1.0, 0.0]]))
        expected = np.exp([1.0, 0.0]) / np.exp([1.0, 0.0]).sum()
        np.testing.assert_allclose(single[0], expected, atol=1e-12)


class TestLevel1(CoreContract, unittest.TestCase):
    level = 1


class TestLevel2(CoreContract, unittest.TestCase):
    level = 2


class TestLevel3(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mod = _load_impl(3)

    def test_mask_hand_example(self):
        q = np.array([[1.0, 0.0], [0.0, 1.0]])
        k = np.array([[1.0, 0.0], [0.0, 1.0]])
        v = np.array([[1.0, 2.0], [3.0, 4.0]])
        allowed = np.array([[True, False], [True, True]])

        out, weights = self.mod.masked_attention(q, k, v, allowed)

        expected_weights = np.array(
            [
                [1.0, 0.0],
                [0.3302384506733431, 0.6697615493266569],
            ]
        )
        expected_out = np.array([[1.0, 2.0], [2.3395230986533138, 3.3395230986533138]])
        np.testing.assert_allclose(weights, expected_weights, atol=1e-12)
        np.testing.assert_allclose(out, expected_out, atol=1e-8)

    def test_masked_weights_are_zero_and_rows_normalized(self):
        rng = np.random.default_rng(3)
        q = rng.normal(size=(3, 2))
        k = rng.normal(size=(4, 2))
        v = rng.normal(size=(4, 3))
        allowed = np.array(
            [
                [True, False, True, False],
                [False, True, True, True],
                [True, True, True, True],
            ]
        )
        out, weights = self.mod.masked_attention(q, k, v, allowed)
        self.assertEqual(weights.shape, (3, 4))
        self.assertEqual(out.shape, (3, 3))
        self.assertTrue(np.all(weights[~allowed] == 0.0))
        np.testing.assert_allclose(weights.sum(axis=1), np.ones(3), atol=1e-12)
        self.assertTrue(np.all(np.isfinite(out)))
        self.assertTrue(np.all(weights >= 0.0))

    def test_a_row_must_have_at_least_one_allowed(self):
        q = np.eye(2)
        k = np.eye(2)
        v = np.eye(2)
        allowed = np.array([[True, False], [False, False]])
        with self.assertRaises(ValueError):
            self.mod.masked_attention(q, k, v, allowed)

    def test_mask_shape_must_match(self):
        q = np.eye(2)
        k = np.eye(2)
        v = np.eye(2)
        with self.assertRaises(ValueError):
            self.mod.masked_attention(q, k, v, np.ones((3, 2), dtype=bool))
        with self.assertRaises(ValueError):
            self.mod.masked_attention(q, k, v, np.ones((2, 1), dtype=bool))

    def test_rejects_bad_attention_shapes(self):
        with self.assertRaises(ValueError):
            self.mod.masked_attention(
                np.ones((2, 3)), np.ones((2, 4)), np.ones((2, 3)), np.ones((2, 2), dtype=bool)
            )
        with self.assertRaises(ValueError):
            self.mod.masked_attention(
                np.ones((2, 0)), np.ones((2, 0)), np.ones((2, 1)), np.ones((2, 2), dtype=bool)
            )


_ALL_CLASSES = [TestLevel1, TestLevel2, TestLevel3]
_ONLY = os.environ.get("P2P_LEVEL", "").strip()
if _ONLY in {"1", "2", "3"}:
    _ALL_CLASSES = [_ALL_CLASSES[int(_ONLY) - 1]]


def load_tests(loader, standard_tests, pattern):
    suite = unittest.TestSuite()
    for cls in _ALL_CLASSES:
        suite.addTests(loader.loadTestsFromTestCase(cls))
    return suite


if __name__ == "__main__":
    unittest.main(verbosity=2)
