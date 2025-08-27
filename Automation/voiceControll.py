import whisper
import requests
import subprocess
import json
import speech_recognition as sr

# Load Whisper model
whisper_model = whisper.load_model("base")

# Hotword for continuous detection
HOTWORD = "hey home"
USE_HOTWORD = False  # Set True to enable hotword detection loop


# 🔊 Record voice from mic
def record_audio(filename="command.wav"):
    recognizer = sr.Recognizer()
    with sr.Microphone() as source:
        print("🎤 Speak now...")
        recognizer.adjust_for_ambient_noise(source, duration=0.3)
        audio = recognizer.listen(source)

    with open(filename, "wb") as f:
        f.write(audio.get_wav_data())

    return filename


# 📝 Transcribe with Whisper
def transcribe(file_path):
    try:
        result = whisper_model.transcribe(file_path)
        return result["text"].strip()
    except Exception as e:
        print("❌ Transcription failed:", e)
        return ""


# 🧠 Parse intent with Ollama
def parse_command_with_ollama(text):
    prompt = f"""
You are a multilingual smart home intent parser.

Your job is to output EXACT JSON with:
- "action": must be exactly "turn on" or "turn off"
- "device": one of ["light", "fan", "tv", "ac"]
- "room": one of ["bedroom", "living room", "kitchen", "raj's room"]

Rules:
1. Understand commands in ANY language.
2. Map all synonyms for ON (switch on, activate, start, power on, enable, open, etc.) → "turn on"
3. Map all synonyms for OFF (switch off, deactivate, stop, power off, disable, close, etc.) → "turn off"
4. Always translate devices/rooms to exact allowed words.
5. If unclear, use null for that field.

Command: "{text}"

Respond ONLY in raw JSON. Example:
{{
  "action": "turn on",
  "device": "light",
  "room": "bedroom"
}}
""".strip()

    try:
        process = subprocess.Popen(
            ["ollama", "run", "mistral"],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8"
        )
        output, error = process.communicate(input=prompt)

        if error:
            print("⚠️ Ollama error:", error.strip())

        raw_output = output.strip()

        # Extract JSON
        json_start = raw_output.find("{")
        json_end = raw_output.rfind("}") + 1
        if json_start == -1 or json_end == -1:
            raise ValueError("No JSON found in LLM output.")

        parsed = json.loads(raw_output[json_start:json_end])

        # Final mapping safety check in Python
        action_map = {
            "switch on": "turn on",
            "activate": "turn on",
            "power on": "turn on",
            "enable": "turn on",
            "open": "turn on",
            "turn on": "turn on",
            "switch off": "turn off",
            "deactivate": "turn off",
            "power off": "turn off",
            "disable": "turn off",
            "close": "turn off",
            "turn off": "turn off"
        }
        if parsed.get("action"):
            parsed["action"] = action_map.get(parsed["action"].lower(), parsed["action"])

        return parsed

    except Exception as e:
        print("❌ LLM parsing failed:", e)
        return None


# 🌐 Send to backend API
def send_command_to_api(data):
    url = "http://localhost:4000/api/device/control"
    try:
        response = requests.post(url, json=data)
        print("✅ API Response:", response.status_code, response.text)
    except Exception as e:
        print("❌ API request failed:", e)


# 🔁 Hotword loop
def hotword_loop():
    recognizer = sr.Recognizer()
    mic = sr.Microphone()

    print("👂 Listening for hotword:", HOTWORD)

    while True:
        with mic as source:
            recognizer.adjust_for_ambient_noise(source, duration=0.3)
            audio = recognizer.listen(source)

        try:
            text = recognizer.recognize_google(audio).lower()
            print("Heard:", text)
            if HOTWORD in text:
                print("🟢 Hotword detected! Listening for command...")
                main()
        except sr.UnknownValueError:
            continue
        except sr.RequestError as e:
            print("❌ Google Speech error:", e)
            break


# 🎯 Main function
def main():
    audio_file = record_audio()
    transcribed = transcribe(audio_file)

    if not transcribed:
        print("❌ Couldn’t understand. Try again.")
        return

    print("🗣️ You said:", transcribed)

    parsed = parse_command_with_ollama(transcribed)

    if parsed:
        print("🧾 Parsed:", parsed)
        send_command_to_api(parsed)
    else:
        print("❌ Couldn’t extract intent.")


# 🚀 Run
if __name__ == "__main__":
    if USE_HOTWORD:
        hotword_loop()
    else:
        main()
