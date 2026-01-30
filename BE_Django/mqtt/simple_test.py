from mqtt_subscriber import MqttSubscriber
import threading

HOST = "192.168.100.60"
PORT = 1884
TOPIC = "farms/1/sectors/1/sensor_data"
def main():
    stop_event = threading.Event()

    def on_msg(jsonData, kang, gun):
        print(jsonData)
        print(kang)
        print(gun)
        print("건강하세요")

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
            pass
    except KeyboardInterrupt:
        stop_event.set()
    finally:
        if hasattr(msb, "stop"):
            msb.stop()

if __name__ == "__main__":
    main()
