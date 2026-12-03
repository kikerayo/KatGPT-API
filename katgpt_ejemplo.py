"""Ejemplo de la API de KatGPT en Python (sin instalar nada: solo la librería estándar).
Saca tu API key gratis en https://kikerayo.github.io/KatGPT-API/#key
"""
import json, os, sys, urllib.error, urllib.request

sys.stdout.reconfigure(encoding="utf-8")  # para que se vean bien los acentos y emojis en Windows

API = "https://ivswjmhzkcmlkhjcvzya.supabase.co/functions/v1/katgpt/v1"
KEY = os.environ.get("KATGPT_KEY") or "kat-TU_KEY"   # pon aquí tu key o en la variable KATGPT_KEY


def katgpt(mensajes, modelo="katgpt"):
    """mensajes = [{"role": "user", "content": "Hola"}] -> texto de la respuesta"""
    body = json.dumps({"model": modelo, "messages": mensajes}).encode()
    req = urllib.request.Request(API + "/chat/completions", data=body, headers={
        "Content-Type": "application/json", "Authorization": "Bearer " + KEY})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.load(r)["choices"][0]["message"]["content"]
    except urllib.error.HTTPError as e:
        raise SystemExit("KatGPT dijo: " + json.load(e)["error"]["message"])


if __name__ == "__main__":
    # 1) una pregunta
    print(katgpt([{"role": "user", "content": "Dime un dato curioso sobre los gatos"}], "katgpt-fast"))

    # 2) un chat que recuerda (Enter vacío para salir)
    historial = []
    while True:
        texto = input("\nTú: ").strip()
        if not texto:
            break
        historial.append({"role": "user", "content": texto})
        respuesta = katgpt(historial)
        historial.append({"role": "assistant", "content": respuesta})
        print("KatGPT:", respuesta)
