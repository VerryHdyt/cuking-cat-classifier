"""Website klasifikasi ras kucing (ResNet50V2) - Flask."""
import io
import json
import os

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import numpy as np
import tensorflow as tf
from flask import Flask, jsonify, render_template, request
from PIL import Image, ImageOps, UnidentifiedImageError

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model", "model_ras_kucing_resnet50v2.keras")
CLASS_PATH = os.path.join(BASE_DIR, "model", "class_names.json")
IMG_SIZE = (224, 224)
TOP_K = 3
MAX_UPLOAD_MB = 8

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_MB * 1024 * 1024

# Model dimuat sekali saat server start (normalisasi sudah ada di dalam model)
model = tf.keras.models.load_model(MODEL_PATH, compile=False)
with open(CLASS_PATH, encoding="utf-8") as f:
    class_names = json.load(f)


def preprocess(file_bytes: bytes) -> np.ndarray:
    img = Image.open(io.BytesIO(file_bytes))
    img = ImageOps.exif_transpose(img).convert("RGB")   # perbaiki rotasi foto HP, buang alpha
    img = img.resize(IMG_SIZE, Image.BILINEAR)
    return np.asarray(img, dtype="float32")[np.newaxis, ...]  # piksel 0-255


@app.route("/")
def index():
    return render_template("index.html", breeds=[c.replace("_", " ") for c in class_names])


@app.post("/predict")
def predict():
    file = request.files.get("gambar")
    if file is None or file.filename == "":
        return jsonify(error="Belum ada gambar yang diunggah."), 400
    try:
        arr = preprocess(file.read())
    except (UnidentifiedImageError, OSError):
        return jsonify(error="File bukan gambar yang valid (gunakan JPG/PNG/WEBP)."), 400

    probs = model.predict(arr, verbose=0)[0]
    top = probs.argsort()[::-1][:TOP_K]
    return jsonify(
        hasil=[{"ras": class_names[i].replace("_", " "), "probabilitas": float(probs[i])} for i in top]
    )


@app.errorhandler(413)
def too_large(_):
    return jsonify(error=f"Ukuran file maksimal {MAX_UPLOAD_MB} MB."), 413


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=False)
