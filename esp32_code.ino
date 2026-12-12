
const int mq135Pin = A0; 
const int mq2Pin = A1;  

const int airQualityThreshold = 400; 
const int smokeGasThreshold = 350;

void setup() {
  
  Serial.begin(9600);
  
  Serial.println("Warming up MQ-135 and MQ-2 sensors...");
  delay(2000); // Brief startup pause
}

void loop() {
 
  int mq135Value = analogRead(mq135Pin);
  int mq2Value = analogRead(mq2Pin);


  Serial.print("MQ-135 (Air Quality): ");
  Serial.print(mq135Value);
  if (mq135Value > airQualityThreshold) {
    Serial.print(" [POOR AIR!]");
  }

  Serial.print("  |  ");

  
  Serial.print("MQ-2 (Smoke/Gas): ");
  Serial.print(mq2Value);
  if (mq2Value > smokeGasThreshold) {
    Serial.print(" [GAS/SMOKE DETECTED!]");
  }

  Serial.println();
  delay(1000);    }