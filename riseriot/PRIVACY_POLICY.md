# Privacy Policy for RiseRiot

**Last updated:** November 25, 2026

Welcome to **RiseRiot** ("we", "our", or "us"). RiseRiot is an interactive smart alarm clock mobile application designed to help users wake up reliably through movement, puzzles, and prayer reminders.

We respect your privacy and are committed to protecting it. This Privacy Policy explains how our application handles information, including sensitive device permissions like the camera and motion sensors.

---

### 1. Information Processing & Permissions

#### A. Camera (`CAMERA`)
* **Purpose**: RiseRiot uses your device's camera exclusively for interactive wake-up challenges (such as the body movement challenge, push-up challenge, and dance challenge).
* **On-Device Real-Time Processing**: Camera frames are analyzed entirely **on your local device** using Google MediaPipe Pose Detection.
* **No Video or Image Collection**: We do **not** record, capture, store, or transmit any photos, video footage, or facial biometric data. Once each video frame is processed in memory to determine pose coordinates, it is immediately discarded.

#### B. Physical Activity & Motion Sensors (`ACTIVITY_RECOGNITION`)
* **Purpose**: RiseRiot utilizes device motion sensors (accelerometer, gyroscope, step counter) solely to detect physical shaking or walking movements required to dismiss motion-based alarms.
* **Local Processing**: Sensor readings are evaluated locally and in real time. They are never transmitted off the device.

#### C. Alarms & Notifications (`USE_EXACT_ALARM`, `SCHEDULE_EXACT_ALARM`, `POST_NOTIFICATIONS`)
* **Purpose**: To guarantee that your scheduled alarms ring reliably at the exact designated time, even in Doze mode or when the phone is locked.
* **Foreground Service**: Audio playback runs via a foreground service with notification controls so alarms and prayer Adhans can sound clearly without interruption.

#### D. Local Storage & Database (`SQLite`)
* **Purpose**: Your alarm times, repeat schedules, custom preferences, and prayer time settings are stored locally on your device in an encrypted SQLite database.
* **No Cloud Account**: RiseRiot does not require an account or login. Your alarm preferences remain solely on your device.

---

### 2. Third-Party Libraries & Services

RiseRiot is built using the Expo / React Native framework and Google MediaPipe on-device machine learning libraries. These libraries operate locally on your device to execute app logic and motion detection. 

We do not sell, rent, or share any personal data with third-party advertisers or data brokers.

---

### 3. Data Retention and Deletion

Because all alarm preferences and records are stored exclusively in your device's local application storage, you maintain full control over your data at all times:
* You can clear app data at any time via Android Settings → Apps → RiseRiot → Storage → Clear Data.
* Uninstalling RiseRiot permanently deletes all locally stored preferences, logs, and databases.

---

### 4. Children’s Privacy

RiseRiot is not directed toward children under the age of 13. We do not knowingly collect personal information from children.

---

### 5. Changes to This Privacy Policy

We may update our Privacy Policy from time to time. Any changes will be posted on this page with an updated revision date.

---

### 6. Contact Us

If you have questions or concerns regarding this Privacy Policy or RiseRiot's privacy practices, please contact us at:

* **Email**: zmahmud26@gmail.com 
* **App**: RiseRiot 
