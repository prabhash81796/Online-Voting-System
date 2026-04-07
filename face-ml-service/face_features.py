import cv2
import torch
import numpy as np
from facenet_pytorch import MTCNN, InceptionResnetV1

# 🔹 Device (CPU is fine)
device = torch.device("cpu")

# 🔹 Face detector (much better than Haar)
mtcnn = MTCNN(
    image_size=160,
    margin=20,
    min_face_size=40,
    thresholds=[0.6, 0.7, 0.7],
    device=device
)

# 🔹 FaceNet model (512-D embeddings)
facenet = InceptionResnetV1(
    pretrained="vggface2"
).eval().to(device)


def extract_face_features(image_path):
    image = cv2.imread(image_path)

    if image is None:
        print("ERROR: Image not loaded")
        return None

    # BGR → RGB
    image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

    # 🔍 Detect & align face
    face_tensor = mtcnn(image_rgb)

    if face_tensor is None:
        print("No face detected")
        return None

    # Add batch dimension
    face_tensor = face_tensor.unsqueeze(0).to(device)

    # 🧠 Generate embedding
    with torch.no_grad():
        embedding = facenet(face_tensor)

    # Convert to Python list (JSON safe)
    return embedding.squeeze().cpu().numpy().tolist()
