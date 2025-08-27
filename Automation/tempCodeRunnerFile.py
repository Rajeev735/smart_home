import whisper
import requests
import subprocess
import json
import speech_recognition as sr

# Load whisper model once
whisper_model = whisper.load_model("base")

# Hotword for continuous detection
HOTWORD = "hey home"
USE_HOTWORD = False  # Set True to enable continuous hotword detection


# 🔊 Record voice from mic and save to .wav
def record_audio(filename="command.wav"):
    recognizer = sr.Recognizer()
    with sr.Microphone() as source:
        print("🎤 Speak now...")
        audio = recognizer.listen(source)

        with open(filename, "wb") as f:
            f.write(audio.get_wav_data())
    return filename


# 📝 Transcribe using Whisper
def transcribe(file_path):
    try:
        result = whisper_model.transcribe(file_path)
        return result["text"]
    except Exception as e:
        print("Transcription failed:", e)
        return ""


# 🧠 Parse user intent using Mistral (Ollama)
def parse_command_with_ollama(text):
    prompt = f"""
You are a smart home assistant. Extract 'action', 'device', and 'room' from the user command below.

Command: "{text}"

Return ONLY JSON like:
{{
  "action": "turn on" or "turn off",
  "device": "light" or "fan" or "tv" or "ac",
  "room": "bedroom" or "living room" or "raj's room"
}}

If anything is missing, leave it blank in the JSON.
"""

    try:
        result = subprocess.run(
            ["ollama", "run", "mistral", "--prompt", prompt],
            capture_output=True,
            text=True
        )

        raw_output = result.stdout.strip()

        start = raw_output.index("{")
        end = raw_output.rindex("}") + 1
        json_text = raw_output[start:end]
        return json.loads(json_text)

    except Exception as e:
        print("LLM parsing failed:", e)
        print("Response:", raw_output if 'raw_output' in locals() else "")
        return None


# 🌐 Send result to backend API
def send_command_to_api(data):
    url = "http://localhost:4000/api/device/control"
    try:
        response = requests.post(url, json=data)
        print("✅ API Response:", response.status_code, response.text)
    except Exception as e:
        print("❌ Failed to send API request:", e)


# 🔁 Always-on hotword loop
def hotword_loop():
    recognizer = sr.Recognizer()
    mic = sr.Microphone()

    print("👂 Listening for hotword... Say:", HOTWORD)

    while True:
        with mic as source:
            audio = recognizer.listen(source)
        try:
            text = recognizer.recognize_google(audio).lower()
            print("Heard:", text)
            if HOTWORD in text:
                print("🟢 Hotword detected! Starting command mode...")
                main()
        except sr.UnknownValueError:
            continue
        except sr.RequestError as e:
            print("Speech service error:", e)
            break


# 🎯 Main execution flow
def main():
    audio_file = record_audio()
    transcribed = transcribe(audio_file)

    if not transcribed:
        print("❌ Couldn’t understand you. Try again.")
        return

    print("🗣️ You said:", transcribed)

    parsed = parse_command_with_ollama(transcribed)

    if parsed:
        print("🧾 Parsed:", parsed)
        send_command_to_api(parsed)
    else:
        print("❌ Sorry, couldn't extract your intent.")



if __name__ == "__main__":
    if USE_HOTWORD:
        hotword_loop()
    else:
        main()
