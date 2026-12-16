
#include <WiFi.h>
#include <Firebase_ESP_Client.h>
#include "addons/TokenHelper.h"
#include "addons/RTDBHelper.h"

// ---------------- WIFI SETTINGS ----------------
#define WIFI_SSID "JioFiber-4"
#define WIFI_PASSWORD "12345678"

// ---------------- FIREBASE SETTINGS ----------------
#define API_KEY "AIzaSyA-nNeGEo48RyaXzkM5bWKx1hxLrF_w3eQ"

#define DATABASE_URL "https://crowdx-55738-default-rtdb.asia-southeast1.firebasedatabase.app/"

// ---------------- SENSOR PINS ----------------
const int mq135Pin = 34;
const int mq2Pin = 35;

// Initial demonstration thresholds.
// Calibrate these using actual sensor readings.
const int airQualityThreshold = 1600;
const int smokeGasThreshold = 1400;

// ---------------- FIREBASE OBJECTS ----------------
FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig config;

bool signupOK = false;

unsigned long lastSendTime = 0;
const unsigned long sendInterval = 2000;

// ---------------- SETUP ----------------
void setup() {
  Serial.begin(115200);

  analogReadResolution(12);
  analogSetPinAttenuation(mq135Pin, ADC_11db);
  analogSetPinAttenuation(mq2Pin, ADC_11db);

  pinMode(mq135Pin, INPUT);
  pinMode(mq2Pin, INPUT);

  Serial.println();
  Serial.println("SMART PANDAL SAFETY SYSTEM");
  Serial.println("Warming up MQ sensors...");

  // A short startup pause only.
  // MQ sensors may require several minutes of stabilization.
  delay(2000);

  // Connect WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  Serial.print("Connecting to WiFi");

  while (WiFi.status() != WL_CONNECTED) {
    Serial.print(".");
    delay(500);
  }

  Serial.println();
  Serial.println("WiFi Connected!");
  Serial.println(WiFi.localIP());

  // Firebase configuration
  config.api_key = API_KEY;
  config.database_url = DATABASE_URL;

  // Anonymous Firebase authentication
  if (Firebase.signUp(&config, &auth, "", "")) {
    Serial.println("Firebase authentication successful!");
    signupOK = true;
  } else {
    Serial.printf(
      "Firebase signup error: %s\n",
      config.signer.signupError.message.c_str()
    );
  }

  config.token_status_callback = tokenStatusCallback;

  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);
}

// ---------------- MAIN LOOP ----------------
void loop() {

  if (Firebase.ready() && signupOK &&
      millis() - lastSendTime >= sendInterval) {

    lastSendTime = millis();

    // Read sensors
    int mq135Value = analogRead(mq135Pin);
    int mq2Value = analogRead(mq2Pin);

    // Determine status
    bool poorAir = mq135Value > airQualityThreshold;
    bool smokeDetected = mq2Value > smokeGasThreshold;

    String airStatus = poorAir ? "POOR AIR" : "NORMAL";
    String smokeStatus = smokeDetected ? "DANGER" : "SAFE";

    String overallStatus =
      (poorAir || smokeDetected) ? "WARNING" : "SAFE";

    // Serial monitor
    Serial.println("-----------------------------");

    Serial.print("MQ135: ");
    Serial.println(mq135Value);

    Serial.print("MQ2: ");
    Serial.println(mq2Value);

    Serial.print("Air Status: ");
    Serial.println(airStatus);

    Serial.print("Smoke Status: ");
    Serial.println(smokeStatus);

    Serial.print("Overall Status: ");
    Serial.println(overallStatus);

    // Prepare Firebase JSON
    FirebaseJson json;

    json.set("mq135", mq135Value);
    json.set("mq2", mq2Value);

    json.set("airStatus", airStatus);
    json.set("smokeStatus", smokeStatus);
    json.set("overallStatus", overallStatus);

    json.set("timestamp", (int)millis());

    // Upload to Firebase
    if (Firebase.RTDB.setJSON(
          &fbdo,
          "/pandal/sensors",
          &json
        )) {

      Serial.println("Firebase update successful!");

    } else {

      Serial.print("Firebase error: ");
      Serial.println(fbdo.errorReason());

    }
  }
}
