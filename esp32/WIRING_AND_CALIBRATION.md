# ESP32 Hardware Wiring, Voltage Safety & Calibration Guide

## 1. Safe Voltage Handling for ESP32 (CRITICAL)

The ESP32 operates at **3.3V logic**. Its GPIO and ADC pins are **NOT 5V tolerant** — connecting a 5V analog or digital output directly can permanently damage the ESP32 ADC or pin!

### A. MQ-2 & MQ-135 Gas Sensors (5V Heater + Voltage Divider)
MQ-2 and MQ-135 sensor modules require **5V** on `VCC` to heat the internal SnO₂ sensing element, which means their `A0` (analog out) pin can swing up to **5V**.

Use a simple **2-resistor voltage divider** between the sensor `A0` pin and ESP32 ADC1 (`GPIO 34` / `GPIO 35`):

```
Sensor A0 (0–5V) ──[ R1 = 10 kΩ ]──┬──> ESP32 ADC Pin (0–3.33V max)
                                   │
                              [ R2 = 20 kΩ ]
                                   │
                                  GND
```

**Math Check:**
$$V_{out} = V_{in} \times \frac{R_2}{R_1 + R_2} = 5.0\text{V} \times \frac{20\text{ k}\Omega}{10\text{ k}\Omega + 20\text{ k}\Omega} = 3.33\text{V}$$
*(Or use `R1 = 1 kΩ`, `R2 = 2 kΩ` for the exact same 2/3 ratio.)*

> **Important:** Use **ADC1** pins (`GPIO 32, 33, 34, 35, 36, 39`) for analog readings. **ADC2 pins cannot be read while Wi-Fi is active** on ESP32!

### B. IR Sensors, Flame Sensor, DHT11, and LDR
- Power the **IR obstacle sensors**, **IR Flame sensor**, **DHT11**, and **LDR divider** from the ESP32 **3.3V** pin so their digital/analog outputs never exceed 3.3V.
- If your IR sensor modules require 5V for sufficient range, add a voltage divider (`10kΩ` + `20kΩ`) on their `OUT` signal lines before connecting to `GPIO 16, 17, 18, 19`.

### C. Powering SG90 Servos & WS2812B LED Strip
- **Never power servos or WS2812B LED strips from the ESP32's onboard 3.3V pin** or USB regulator — high current draw causes brownouts and Wi-Fi resets!
- Use an external **5V 2A–3A DC power supply** connected to the servo `VCC` and LED strip `+5V` rails.
- Connect **all GND wires together** (External 5V GND ↔ ESP32 GND ↔ Sensor GND).
- Place a `330 Ω` resistor in series on `GPIO 27` (WS2812B data line) and a `1000 µF` electrolytic capacitor across the 5V supply rails.

---

## 2. Default Pin Map (`config.h`)

| Component | ESP32 Pin | Notes |
|---|---|---|
| Gate 1 IR Outside (A) | `GPIO 16` | Digital IN |
| Gate 1 IR Inside (B) | `GPIO 17` | Digital IN |
| Gate 2 IR Outside (A) | `GPIO 18` | Digital IN |
| Gate 2 IR Inside (B) | `GPIO 19` | Digital IN |
| MQ-2 Smoke/Gas (A0) | `GPIO 34` | ADC1 via 10k/20k divider |
| MQ-135 Air Quality (A0) | `GPIO 35` | ADC1 via 10k/20k divider |
| LDR Light Sensor | `GPIO 32` | ADC1 with 10k pull-down/up |
| Flame Sensor (D0) | `GPIO 33` | Active LOW |
| DHT11 Data | `GPIO 4` | Add 10kΩ pull-up if bare sensor |
| Gate 1 Servo (SG90) | `GPIO 25` | PWM + External 5V |
| Gate 2 Servo (SG90) | `GPIO 26` | PWM + External 5V |
| WS2812B LED Strip | `GPIO 27` | 330Ω series resistor + Ext 5V |
| Lighting MOSFET Gate | `GPIO 14` | Logic-level N-MOSFET (e.g. IRLZ44N) |
| Active Buzzer | `GPIO 13` | 3.3V buzzer or NPN transistor driver |
| OLED SSD1306 I2C | `GPIO 21 (SDA)`, `GPIO 22 (SCL)` | 3.3V I2C |

---

## 3. Sensor Calibration Notes

1. **MQ-2 & MQ-135 Burn-In & Baseline:**
   - Power MQ sensors for **24 hours** (preheat) before final competition calibration; during live demos allow at least **2–3 minutes** warm-up for readings to stabilize.
   - Record clean-air baseline values in your venue (typically `120–240` on the `0–1023` scaled prototype index).
   - Remember: MQ sensors provide **indicative prototype readings**, not certified AQI or exact gas ppm.
2. **IR Sensor Potentiometer Adjustment:**
   - Adjust the blue trimmer potentiometer on each IR module so detection range matches your gate corridor width (~10–25 cm) without triggering on the opposite wall.
   - Verify `A -> B` increments **Entries** and `B -> A` increments **Exits**.
3. **LDR Darkness Threshold:**
   - Read `ldrValue` in room light vs covered/night conditions via Serial Monitor (`115200 baud`), then set `LDR_DARK_THRESHOLD` in `config.h` halfway between the two values.

---

## 4. Safe Bench Testing Procedure

1. **Test without Servos First:** Upload firmware, open Serial Monitor (`115200 baud`), and verify IR counting, DHT11, LDR, and MQ readings.
2. **Test Offline Safety Independence:** Disconnect your Wi-Fi router / hotspot and trigger the Flame sensor (hold a small lighter flame ~20 cm away briefly, safely) — verify both servos immediately swing to `OPEN (90°)` and the OLED displays `EVACUATE!` even without internet.
3. **Test Crowd Danger (>85%):** Temporarily set `maxCapacity = 10` in Firebase `/pandal/settings` or `config.h`, trigger 9 entries (`90%`), and verify Entry Gate 1 closes while Exit Gate 2 remains OPEN.
4. **Verify Emergency Priority:** While Gate 1 is closed from Crowd Danger (`90%`), trigger the Flame sensor — verify **both Gate 1 and Gate 2 immediately open**.
