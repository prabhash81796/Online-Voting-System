from flask import Flask, request, jsonify
import tempfile, os
from face_features import extract_face_features
from cryptography.fernet import Fernet
import numpy as np
import base64
from sklearn.metrics.pairwise import cosine_similarity

print("app.py is running")

app = Flask(__name__)

# 🔒 LOAD KEY FROM ENVIRONMENT
# Generate a new key with Fernet.generate_key() and set as FERNET_KEY env var
DEFAULT_KEY = b"aCYLUaCs8ipfogyj0PblNwvur4s-DHW7mf3nDqcC9co=" 
KEY = os.environ.get("FERNET_KEY", DEFAULT_KEY.decode()).encode()
cipher = Fernet(KEY)


def encrypt_vector(vector):
    vector_np = np.array(vector, dtype=np.float32)
    encrypted_bytes = cipher.encrypt(vector_np.tobytes())
    encrypted_base64 = base64.b64encode(encrypted_bytes).decode("utf-8")
    return encrypted_base64


def decrypt_vector(encrypted_base64):
    encrypted_bytes = base64.b64decode(encrypted_base64)
    decrypted_bytes = cipher.decrypt(encrypted_bytes)
    vector = np.frombuffer(decrypted_bytes, dtype=np.float32)
    return vector


@app.route("/extract-face", methods=["POST"])
def extract_face():

    if "images" not in request.files:
        return jsonify({"success": False, "message": "Images not provided"})

    files = request.files.getlist("images")
    vectors = []

    for file in files:
        temp = tempfile.NamedTemporaryFile(delete=False, suffix=".jpg")
        temp.close()

        file.save(temp.name)
        vector = extract_face_features(temp.name)

        try:
            os.remove(temp.name)
        except Exception as e:
            print(f"⚠️  Temp file cleanup error: {e}")

        if vector is not None:
            vectors.append(vector)

    if len(vectors) == 0:
        return jsonify({"success": False, "message": "No face detected"})

    combined_vector = np.mean(np.array(vectors), axis=0).tolist()
    encrypted_vector = encrypt_vector(combined_vector)

    return jsonify({
        "success": True,
        "encrypted_vector": encrypted_vector
    })


@app.route("/verify-face", methods=["POST"])
def verify_face():
    try:
        if "images" not in request.files or "stored_vector" not in request.form:
            return jsonify({
                "success": False,
                "message": "Missing images or stored_vector"
            })

        files = request.files.getlist("images")
        stored_vector_base64 = request.form["stored_vector"]

        if len(files) == 0:
            return jsonify({
                "success": False,
                "message": "No images received"
            })

        # 🔧 FIX: Use ALL images (average) instead of only last — matches registration flow
        vectors = []
        for file in files:
            temp = tempfile.NamedTemporaryFile(delete=False, suffix=".jpg")
            temp.close()
            file.save(temp.name)

            vector = extract_face_features(temp.name)

            try:
                os.remove(temp.name)
            except:
                pass

            if vector is not None:
                vectors.append(vector)

        if len(vectors) == 0:
            return jsonify({
                "success": False,
                "message": "Face not detected in live images"
            })

        # Average all detected face vectors for robustness
        live_vector = np.mean(np.array(vectors), axis=0).tolist()

        stored_vector = decrypt_vector(stored_vector_base64)

        print(f"Live vector length: {len(live_vector)}, Stored vector length: {len(stored_vector)}, Images used: {len(vectors)}/{len(files)}")

        if len(live_vector) != len(stored_vector):
            return jsonify({
                "success": False,
                "message": "Vector size mismatch"
            })

        similarity = cosine_similarity(
            [live_vector],
            [stored_vector]
        )[0][0]

        print("Face similarity:", similarity)

        THRESHOLD = 0.80

        if similarity >= THRESHOLD:
            return jsonify({
                "success": True,
                "match": True,
                "similarity": float(similarity)
            })
        else:
            return jsonify({
                "success": True,
                "match": False,
                "similarity": float(similarity)
            })

    except Exception as e:
        print("VERIFY FACE ERROR:", str(e))
        import traceback
        traceback.print_exc()
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500


# 🔒 NEW: Face Deduplication — check if this face already exists in the database
@app.route("/check-duplicate-face", methods=["POST"])
def check_duplicate_face():
    try:
        if "images" not in request.files or "all_vectors" not in request.form:
            return jsonify({
                "success": False,
                "message": "Missing images or all_vectors"
            })

        files = request.files.getlist("images")
        all_vectors_json = request.form["all_vectors"]

        import json
        all_stored_vectors = json.loads(all_vectors_json)

        if len(all_stored_vectors) == 0:
            return jsonify({"success": True, "duplicate": False})

        # Extract features from new face
        vectors = []
        for file in files:
            temp = tempfile.NamedTemporaryFile(delete=False, suffix=".jpg")
            temp.close()
            file.save(temp.name)
            vector = extract_face_features(temp.name)
            try:
                os.remove(temp.name)
            except:
                pass
            if vector is not None:
                vectors.append(vector)

        if len(vectors) == 0:
            return jsonify({"success": False, "message": "No face detected in images"})

        new_vector = np.mean(np.array(vectors), axis=0)

        THRESHOLD = 0.80

        # Compare against every stored vector
        for stored_b64 in all_stored_vectors:
            try:
                stored_vector = decrypt_vector(stored_b64)
                if len(new_vector) != len(stored_vector):
                    continue
                sim = cosine_similarity([new_vector], [stored_vector])[0][0]
                print(f"Dedup check similarity: {sim:.4f}")
                if sim >= THRESHOLD:
                    return jsonify({
                        "success": True,
                        "duplicate": True,
                        "similarity": float(sim)
                    })
            except Exception as inner_e:
                print(f"Skipping vector due to error: {inner_e}")
                continue

        return jsonify({"success": True, "duplicate": False})

    except Exception as e:
        print("DUPLICATE CHECK ERROR:", str(e))
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "message": str(e)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
