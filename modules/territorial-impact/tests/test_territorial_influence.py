import unittest
from shapely.geometry import box, mapping
from territorial_influence import integrate

def geometry(x1,y1,x2,y2):
    return mapping(box(x1,y1,x2,y2))

def record():
    return {"territory_id":"test", "boundary_version":"v1", "country":"SV",
            "period":"2026-11", "boundary_source":"unit fixture",
            "footprint":geometry(-89,13,-88.9,13.1), "layers":[]}

def layer(c, direction="incoming", aid=None, aii=None):
    return {"component":c, "direction":direction, "status":"available",
            "source":"unit fixture", "source_date":"2026-11-01", "method":"fixture",
            "aid_criterion":"fixture", "aii_criterion":"fixture", "confidence":"low",
            "aid":aid or geometry(-89,13,-88.95,13.05),
            "aii":aii or geometry(-89,13,-88.8,13.2)}

class InfluenceTest(unittest.TestCase):
    def test_missing_not_zero(self):
        out=integrate(record())
        self.assertIsNone(out["directions"]["incoming"]["aid"])
        self.assertEqual(len(out["directions"]["incoming"]["missing_components"]),11)
    def test_union_no_double_count_and_no_area_limit(self):
        r=record()
        r["layers"]=[layer("soil"),layer("climate")]
        out=integrate(r)
        self.assertAlmostEqual(out["directions"]["incoming"]["aii"]["area_ha"],
                               out["components"][0]["aii"]["area_ha"])
        self.assertGreater(out["footprint"]["area_ha"],1000)
        self.assertEqual(out["directions"]["incoming"]["status"],"partial")
    def test_separate_directions_and_credit(self):
        r=record()
        r["layers"]=[layer("soil"),layer("soil","outgoing")]
        out=integrate(r)
        self.assertEqual(out["directions"]["incoming"]["available_components"],["soil"])
        self.assertEqual(out["directions"]["outgoing"]["available_components"],["soil"])
        self.assertEqual(out["carbon_credit_eligibility"],"not_assessed")
    def test_invalid_containment(self):
        r=record()
        r["layers"]=[layer("soil",aid=geometry(-89,13,-88,14))]
        with self.assertRaises(ValueError): integrate(r)
    def test_duplicate(self):
        r=record()
        r["layers"]=[layer("soil"),layer("soil")]
        with self.assertRaises(ValueError): integrate(r)
    def test_not_applicable_requires_evidence(self):
        r=record()
        r["layers"]=[{"component":"noise","direction":"incoming","status":"not_applicable",
                       "reason":"fixture","source":"fixture"}]
        out=integrate(r)
        self.assertNotIn("noise",out["directions"]["incoming"]["missing_components"])
        self.assertIsNone(out["directions"]["incoming"]["aid"])

if __name__=="__main__": unittest.main()
