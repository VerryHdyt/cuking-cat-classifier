# Website Klasifikasi Ras Kucing (ResNet50V2)

Website sederhana berbasis Flask untuk memprediksi 12 ras kucing dari foto.

## Struktur folder
```
web-kucing/
├── app.py
├── requirements.txt
├── model/
│   ├── model_ras_kucing_resnet50v2.keras   <- letakkan model di sini
│   └── class_names.json
├── templates/index.html
└── static/ (style.css, app.js)
```

## Menjalankan di komputer sendiri
1. Salin file model `.keras` ke folder `model/` dengan nama `model_ras_kucing_resnet50v2.keras`.
2. Buat virtual environment lalu pasang dependensi (Python 3.10 - 3.12):
   ```bash
   python3 -m venv venv
   source venv/bin/activate        # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Jalankan:
   ```bash
   python app.py
   ```
4. Buka http://127.0.0.1:5000 di browser.

Catatan: model disimpan dengan Keras 3.x, jadi gunakan TensorFlow 2.20 atau lebih baru.
Pemuatan model saat server pertama kali jalan butuh beberapa detik.

## Cara kerja singkat
- Gambar di-resize ke 224x224 dan dikirim apa adanya (piksel 0-255) ke model,
  karena normalisasi ke [-1, 1] sudah menjadi layer di dalam model.
- Server mengembalikan 3 ras dengan probabilitas tertinggi dalam format JSON.
