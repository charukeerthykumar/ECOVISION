# EcoVision – AI-Powered Waste Classification System

EcoVision is a real-time waste detection system built using **YOLOv8**, **OpenCV**, and **PyTorch** to classify waste into multiple categories using computer vision. The project was trained on a custom dataset curated from self-collected campus images and publicly available waste datasets.

## Features

- Real-time object detection using webcam
- Detection across 7 waste categories
- Custom dataset creation and annotation
- YOLOv8 object detection model
- OpenCV-based live inference
- Model evaluation using Precision, Recall, mAP, F1 Score, and Confusion Matrix

---

## Tech Stack

- Python
- YOLOv8 (Ultralytics)
- PyTorch
- OpenCV
- Roboflow
- Google Colab

---

## Dataset

- Total Images: **1690+**
- Classes: **7**
    - Cardboard
    - Glass
    - Kitchen Waste
    - Metal
    - Paper
    - Plastic
    - Rubber

The dataset was curated by combining self-collected images with publicly available waste datasets and annotated using Roboflow.

---

## Training

- Model: YOLOv8 Nano
- Epochs: 50
- Image Size: 640×640
- Platform: Google Colab

---

## Results

| Metric | Score |
|---------|------:|
| Precision | 58.1% |
| Recall | 47.7% |
| mAP@50 | 49.2% |
| mAP@50-95 | 34.6% |

---

## Repository Structure

```
EcoVision/
├── notebooks/
├── models/
├── results/
├── demo/
├── datasets/
├── webcam.py
├── predict.py
├── requirements.txt
└── README.md
```

---

## Future Improvements

- Streamlit Web Interface
- Raspberry Pi Deployment
- Mobile Integration
- Model Optimization

---