#!/usr/bin/env python3
import json
import inspect
import signal
import sys
from typing import Any, Callable, Optional

import paho.mqtt.client as mqtt


class MqttSubscriber:
    def __init__(
        self,
        host: str,
        port: int,
        topic: str,
        callback: Callable[..., Any],
        *,
        callback_args: Optional[tuple] = None,
        callback_kwargs: Optional[dict] = None,
        qos: int = 0,
        client_id: str = "",
        keepalive: int = 60,
        username: Optional[str] = None,
        password: Optional[str] = None,
        tls: bool = False,
        cafile: Optional[str] = None,
    ) -> None:
        self._host = host
        self._port = port
        self._topic = topic
        self._callback = callback
        self._callback_args = callback_args or ()
        self._callback_kwargs = callback_kwargs or {}
        self._qos = qos
        self._keepalive = keepalive

        self._client = mqtt.Client(
            mqtt.CallbackAPIVersion.VERSION2,
            client_id=client_id,
            protocol=mqtt.MQTTv311,
            transport="tcp",
            reconnect_on_failure=True,
        )

        if username is not None:
            self._client.username_pw_set(username, password)

        if tls:
            if cafile:
                self._client.tls_set(ca_certs=cafile)
            else:
                self._client.tls_set()

        self._client.on_connect = self._on_connect
        self._client.on_disconnect = self._on_disconnect
        self._client.on_message = self._on_message

    def start(self) -> None:
        rc = self._client.connect(self._host, self._port, keepalive=self._keepalive)
        if rc != 0:
            raise RuntimeError(f"connect() failed: rc={rc}")
        self._client.loop_start()

    def stop(self) -> None:
        self._client.loop_stop()
        self._client.disconnect()

    def _on_connect(self, c, userdata, connect_flags, reason_code, properties) -> None:
        if reason_code == 0:
            c.subscribe(self._topic, qos=self._qos)
            print(f"[MQTT] subscribed: {self._topic} qos={self._qos}")
        else:
            print(f"[MQTT] connect failed, reason_code={reason_code}", file=sys.stderr)

    def _on_disconnect(self, c, userdata, disconnect_flags, reason_code, properties) -> None:
        print(f"[MQTT] disconnected, reason_code={reason_code}", file=sys.stderr)

    def _on_message(self, c, userdata, msg) -> None:
        try:
            raw = msg.payload.decode("utf-8", errors="replace")
            json_data = json.loads(raw)
        except Exception as exc:
            print(f"[MQTT] invalid JSON payload: {exc}", file=sys.stderr)
            return

        self._dispatch_callback(json_data)

    def _dispatch_callback(self, json_data: Any) -> None:
        args = (json_data,) + tuple(self._callback_args)
        kwargs = dict(self._callback_kwargs)

        try:
            self._callback(*args, **kwargs)
            return
        except TypeError:
            if args != (json_data,):
                self._callback(json_data)
                return
            raise


def _supports_n_args(func: Callable[..., Any], n: int) -> bool:
    try:
        sig = inspect.signature(func)
    except (TypeError, ValueError):
        return True

    params = sig.parameters.values()
    if any(p.kind == inspect.Parameter.VAR_POSITIONAL for p in params):
        return True

    positional = [
        p
        for p in params
        if p.kind in (inspect.Parameter.POSITIONAL_ONLY, inspect.Parameter.POSITIONAL_OR_KEYWORD)
    ]
    min_args = sum(1 for p in positional if p.default is inspect._empty)
    max_args = len(positional)
    return min_args <= n <= max_args


def _handle_stop(signum, frame):
    raise KeyboardInterrupt


def run_forever(subscriber: MqttSubscriber) -> None:
    signal.signal(signal.SIGINT, _handle_stop)
    signal.signal(signal.SIGTERM, _handle_stop)
    subscriber.start()
    try:
        signal.pause()
    except KeyboardInterrupt:
        pass
    finally:
        subscriber.stop()


if __name__ == "__main__":
    print("This module provides MqttSubscriber; import and use it in your app.")
