import faiss
import numpy as np
import os
import json

DIM = 384

# Paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATA_DIR = os.path.join(BASE_DIR, "../data")

os.makedirs(DATA_DIR, exist_ok=True)

index_path = os.path.join(DATA_DIR, "faiss.index")
mapping_path = os.path.join(DATA_DIR, "mapping.json")

# Load / create FAISS index
if os.path.exists(index_path):
    index = faiss.read_index(index_path)
else:
    index = faiss.IndexFlatL2(DIM)

# Load / create mapping
if os.path.exists(mapping_path):
    with open(mapping_path, "r") as f:
        mapping = json.load(f)
else:
    mapping = {}

# 🔹 ADD VECTOR (FIXED)
def add_vector(vector, memory_id):
    vec = np.array([vector]).astype('float32')
    index.add(vec)

    # vector position = current length before adding
    vector_id = str(index.ntotal - 1)

    mapping[vector_id] = memory_id

    # save everything
    faiss.write_index(index, index_path)
    with open(mapping_path, "w") as f:
        json.dump(mapping, f)


# 🔹 SEARCH VECTOR (FIXED)
def search_vector(query_vector, k=3):
    vec = np.array([query_vector]).astype('float32')
    distances, indices = index.search(vec, k)

    memory_ids = []

    for idx in indices[0]:
        idx = str(idx)
        if idx in mapping:
            memory_ids.append(mapping[idx])

    return memory_ids