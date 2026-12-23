import importlib.util
import json
import unittest
from pathlib import Path
from unittest.mock import patch
spec=importlib.util.spec_from_file_location("collector",Path(__file__).with_name("collect-weather.py"))
c=importlib.util.module_from_spec(spec)
spec.loader.exec_module(c)
class WeatherPoints(unittest.TestCase):
    def test_policy(self):
        conf=json.loads((Path(__file__).resolve().parents[1]/"config/weather-points.json").read_text())
        self.assertEqual(conf["pollHours"],6)
        self.assertEqual(len(conf["points"]),len({z["id"] for z in conf["points"]}))
        self.assertEqual(len({s for z in conf["points"] for s in z["surfaces"]}),sum(len(z["surfaces"]) for z in conf["points"]))
        for z in conf["points"]:
            self.assertEqual(z["id"],f'{z["lat"]:.4f},{z["lon"]:.4f},{z["alt"]}')
    def test_cache(self):
        now=1800000000000
        z={"id":"42.8295,74.5736,855","lat":42.8295,"lon":74.5736,"alt":855}
        conf={"schemaVersion":2,"pollHours":6,"zones":[z]}
        old={"zone":z,"next":now+1,"rows":[{"temp":-12}]}
        with patch.object(c.time,"time",return_value=now/1000),patch.object(c.time,"sleep"),patch.object(c,"request") as req:
            self.assertEqual(c.collect(conf,{"locations":{z["id"]:old}})["locations"][z["id"]],old)
            req.assert_not_called()
            req.return_value=({"zone":z,"status":"ok"},0)
            c.collect(conf,{})
            req.assert_called_once_with(z,{},now,6*c.HOUR)
    def test_headers(self):
        self.assertEqual(c.next_at({},0,6*c.HOUR),6*c.HOUR)
        self.assertEqual(c.next_at({"Cache-Control":"max-age=28800"},0,6*c.HOUR),8*c.HOUR)
if __name__=="__main__":
    unittest.main()
