import pandas as pd
import joblib
import sys
import json
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)

model_path = os.path.join(ROOT_DIR, "models", "ids_model.pkl")
features_path = os.path.join(ROOT_DIR, "models", "feature_columns.pkl")
method_path = os.path.join(ROOT_DIR, "models", "method_encoder.pkl")
endpoint_path = os.path.join(ROOT_DIR, "models", "endpoint_mapping.pkl")

model = joblib.load(model_path)
feature_columns = joblib.load(features_path)
method_encoder = joblib.load(method_path)
endpoint_mapping = joblib.load(endpoint_path)

input_data = json.loads(sys.argv[1])

method_encoded = method_encoder.transform([input_data.get('method', 'GET')])[0]
endpoint_encoded = endpoint_mapping.get(input_data.get('endpoint', '/'), 0)

df = pd.DataFrame([{
    'method_encoded': method_encoded,
    'endpoint_encoded': endpoint_encoded,
    'url_length': input_data.get('url_length', 0),
    'payload_length': input_data.get('payload_length', 0),
    'param_count': input_data.get('param_count', 0),
    'has_special_chars': input_data.get('has_special_chars', 0),
    'has_long_value': input_data.get('has_long_value', 0),
    'request_rate': input_data.get('request_rate', 1)
}])

prediction = model.predict(df)
print(prediction[0])
