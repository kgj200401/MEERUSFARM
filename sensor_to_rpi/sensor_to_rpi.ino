#include <ArduinoJson.h>
#include <HardwareSerial.h>
#include "DHT.h"

// --- 핀 설정 ---
#define DHTPIN 4      // 온습도 센서 (Digital)  
#define DHTTYPE DHT11 // DHT11 센서 사용

#define RXD2 16       // UART RX
#define TXD2 17       // UART TX

// 아날로그 입력 핀 설정 (ESP32의 ADC1 채널 사용 권장)
const int illum_pin = 34; // 조도 센서 (입력 전용 핀)
const int air_pin = 35;   // 대기질 센서 (입력 전용 핀 - 34번과 충돌 방지 위해 35로 변경)

// 객체 생성
HardwareSerial mySerial(2); 
DHT dht(DHTPIN, DHTTYPE);

void setup() {
  Serial.begin(115200);
  mySerial.begin(115200, SERIAL_8N1, RXD2, TXD2);
  dht.begin(); 
  
  // 핀 모드 설정 (아날로그 입력은 별도 설정 없어도 되지만 명시적으로)
  pinMode(illum_pin, INPUT);
  pinMode(air_pin, INPUT);

  Serial.println("ESP32 Multi-Sensor JSON System Started...");
}

void loop() {
  // 1. 센서 값 읽기
  int illumValue = analogRead(illum_pin); // 조도 값 읽기
  int airValue = analogRead(air_pin);     // 대기질 값 읽기
  
  float h = dht.readHumidity();
  float t = dht.readTemperature();

  // DHT 센서 오류 체크
  if (isnan(h) || isnan(t)) {
    Serial.println("Failed to read from DHT sensor!");
    // 오류가 나도 멈추지 않고 다음 루프로 넘어가도록 return 대신 에러 메시지 전송 로직을 넣거나,
    // 여기서는 일단 넘어가되 JSON에는 null이나 0이 들어가지 않도록 주의합니다.
    return; 
  }

  // 2. JSON 문서 생성
  JsonDocument doc; 
  doc["illumination"] = illumValue; // 조도
  doc["air_quality"] = airValue;    // 대기질 (새로 추가)
  doc["air_humidity"] = h;              // 습도
  doc["air_temperature"] = t;           // 온도

  // 3. UART로 JSON 전송
  serializeJson(doc, mySerial);
  mySerial.println(); 

  // 4. PC 시리얼 모니터 확인용
  serializeJson(doc, Serial);
  Serial.println();

  // DHT11 안정성을 위해 2초 대기 (1초는 간혹 불안정할 수 있음)
  delay(2000); 
}