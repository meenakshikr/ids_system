import pandas as pd
import joblib
import sys
import json
import os

# Get current file directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Go to project root
ROOT_DIR = os.path.dirname(BASE_DIR)

# Build correct paths
model_path = os.path.join(ROOT_DIR, "models", "ids_model.pkl")
columns_path = os.path.join(ROOT_DIR, "models", "feature_columns.pkl")

# Load model
model = joblib.load(model_path)
columns = joblib.load(columns_path)

# Input from Node
input_data = json.loads(sys.argv[1])

df = pd.DataFrame([input_data])

# Encode
df = pd.get_dummies(df)

# Align columns
df = df.reindex(columns=columns, fill_value=0)

# Predict
prediction = model.predict(df)

print(prediction[0])