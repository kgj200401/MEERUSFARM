from mqtt_subscriber import MqttSubscriber
import threading
import time
import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]
sys.path.append(str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "BE_django.settings")
import django

django.setup()

from farms.models import Sector

HOST = "43.203.217.101"
PORT = 1884
TOPIC = "farms/1/sectors/1/sensor_data"
def main():
    stop_event = threading.Event()
    latest_payload = {"data": None, "ts": None}
    last_saved = 0.0

    def on_msg(jsonData, kang, gun):
        latest_payload["data"] = jsonData
        latest_payload["ts"] = time.time()

    msb = MqttSubscriber(
        host=HOST,
        port=PORT,
        topic=TOPIC,
        callback=on_msg,
        callback_args=("kang변수에 집어넣을 데이터", "gun변수에 집어넣을 데이터"),
    )
    msb.start()

    def _handle_sigint(signum, frame):
        stop_event.set()

    try:
        import signal

        signal.signal(signal.SIGINT, _handle_sigint)
    except Exception:
        pass

    try:
        while not stop_event.wait(0.5):  # SIGINT를 받기 위해 주기적으로 깨어남
            now = time.time()
            if latest_payload["data"]:
                # write at most once per 30 seconds using latest payload
                if now - last_saved >= 30:
                    data = latest_payload["data"]
                    sector = Sector.objects.filter(id=1, farm_id=1).first()
                    if sector:
                        soil_npk = data.get("soil_npk") or {}
                        npk = {
                            "N": soil_npk.get("soil_n"),
                            "P": soil_npk.get("soil_p"),
                            "K": soil_npk.get("soil_k"),
                        }
                        sector.soil_temperature = data.get("soil_temperature", sector.soil_temperature)
                        sector.soil_humidity = data.get("soil_humidity", sector.soil_humidity)
                        sector.soil_ph = data.get("soil_ph", sector.soil_ph)
                        sector.soil_npk = {k: v for k, v in npk.items() if v is not None} or sector.soil_npk
                        sector.air_temperature = data.get("air_temperature", sector.air_temperature)
                        sector.air_humidity = data.get("air_humidity", sector.air_humidity)
                        sector.illumination = data.get("illumination", sector.illumination)
                        sector.save(
                            update_fields=[
                                "soil_temperature",
                                "soil_humidity",
                                "soil_ph",
                                "soil_npk",
                                "air_temperature",
                                "air_humidity",
                                "illumination",
                            ]
                        )
                        print("Saved sector(1) data from MQTT payload.")
                    last_saved = now
    except KeyboardInterrupt:
        stop_event.set()
    finally:
        if hasattr(msb, "stop"):
            msb.stop()

if __name__ == "__main__":
    main()
