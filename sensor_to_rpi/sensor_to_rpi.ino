#include <ArduinoJson.h>
#include <HardwareSerial.h>

#define RXD2 16
#define TXD2 17
HardwareSerial mySerial(2); 

const int sensorPin = 34;

void setup() {
  Serial.begin(115200);
  mySerial.begin(115200, SERIAL_8N1, RXD2, TXD2);
  Serial.println("ESP32 JSON UART Started...");
}

void loop() {
  int sensorValue = analogRead(sensorPin);

  // 1. JSON 문서 생성
  JsonDocument doc; 
  doc["sensor"] = "illumination";
  doc["value"] = sensorValue;

  // 2. JSON을 문자열로 변환하여 전송
  // mySerial로 직렬화하여 한 줄씩 보냅니다.
  serializeJson(doc, mySerial);
  mySerial.println(); // 줄바꿈을 보내야 라즈베리 파이에서 한 줄 단위로 읽기 편합니다.

  // 시리얼 모니터 확인용
  serializeJson(doc, Serial);
  Serial.println();

  delay(1000); // 1초 간격 전송
}