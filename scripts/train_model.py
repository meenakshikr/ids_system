import pandas as pd
import joblib
import os
import json
from datetime import datetime

from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import LabelEncoder
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.svm import SVC
from sklearn.metrics import (
    classification_report, 
    confusion_matrix, 
    accuracy_score,
    precision_score,
    recall_score,
    f1_score
)

PROJECT_ROOT = "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject"
MODEL_DIR = os.path.join(PROJECT_ROOT, "models")
DATA_PATH = os.path.join(PROJECT_ROOT, "dataset", "processed", "requests.csv")

os.makedirs(MODEL_DIR, exist_ok=True)

COLUMNS = [
    'method', 'endpoint', 'url_length', 'payload_length', 
    'param_count', 'has_special_chars', 'has_long_value', 'request_rate'
]

FEATURE_COLS = [
    'method_encoded', 'endpoint_encoded', 'url_length', 
    'payload_length', 'param_count', 'has_special_chars', 
    'has_long_value', 'request_rate'
]


def load_data():
    if not os.path.exists(DATA_PATH):
        print(f"Error: Dataset not found at {DATA_PATH}")
        print("Run: node scripts/simulate.js && node scripts/collect_data.js")
        return None, None
    
    df = pd.read_csv(DATA_PATH)
    print(f"Dataset loaded: {len(df)} records")
    print(f"Columns: {list(df.columns)}")
    print(f"\nClass distribution:\n{df['label'].value_counts()}")
    return df

def encode_features(df):
    df_encoded = df.copy()
    
    le_method = LabelEncoder()
    df_encoded['method_encoded'] = le_method.fit_transform(df_encoded['method'])
    
    endpoint_mapping = {ep: i for i, ep in enumerate(df_encoded['endpoint'].unique())}
    df_encoded['endpoint_encoded'] = df_encoded['endpoint'].map(endpoint_mapping)
    
    joblib.dump(le_method, os.path.join(MODEL_DIR, "method_encoder.pkl"))
    joblib.dump(endpoint_mapping, os.path.join(MODEL_DIR, "endpoint_mapping.pkl"))
    
    return df_encoded, le_method, endpoint_mapping

def prepare_features(df):
    X = df[FEATURE_COLS].values
    y = df['label'].values
    
    return X, y

def train_models(X_train, X_test, y_train, y_test):
    models = {
        'Random Forest': RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42),
        'Decision Tree': DecisionTreeClassifier(max_depth=10, random_state=42),
        'Logistic Regression': LogisticRegression(max_iter=1000, random_state=42),
        'Gradient Boosting': GradientBoostingClassifier(n_estimators=100, max_depth=5, random_state=42)
    }
    
    results = {}
    best_model = None
    best_f1 = 0
    feature_importances = None
    
    print("\n" + "="*60)
    print("  MODEL TRAINING & EVALUATION")
    print("="*60)
    
    for name, model in models.items():
        print(f"\n--- {name} ---")
        
        model.fit(X_train, y_train)
        y_pred = model.predict(X_test)
        
        accuracy = accuracy_score(y_test, y_pred)
        precision = precision_score(y_test, y_pred, pos_label='attack', zero_division=0)
        recall = recall_score(y_test, y_pred, pos_label='attack', zero_division=0)
        f1 = f1_score(y_test, y_pred, pos_label='attack', zero_division=0)
        
        print(f"Accuracy:  {accuracy:.4f}")
        print(f"Precision: {precision:.4f}")
        print(f"Recall:    {recall:.4f}")
        print(f"F1-Score:  {f1:.4f}")
        
        cv_scores = cross_val_score(model, X_train, y_train, cv=5)
        print(f"CV Score:  {cv_scores.mean():.4f} (+/- {cv_scores.std()*2:.4f})")
        
        if hasattr(model, 'feature_importances_'):
            importances = model.feature_importances_
            indices = importances.argsort()[::-1]
            feature_names_display = ['method', 'endpoint', 'url_length', 'payload_length', 
                                       'param_count', 'special_chars', 'long_value', 'request_rate']
            print("\nTop Features:")
            for i in range(min(5, len(indices))):
                print(f"  {feature_names_display[indices[i]]}: {importances[indices[i]]:.4f}")
            feature_importances = list(zip(feature_names_display, importances))
        
        results[name] = {
            'accuracy': accuracy,
            'precision': precision,
            'recall': recall,
            'f1': f1,
            'cv_score': cv_scores.mean()
        }
        
        if f1 > best_f1:
            best_f1 = f1
            best_model = model
            best_name = name
    
    print(f"\n{'='*60}")
    print(f"Best Model: {best_name} (F1: {best_f1:.4f})")
    print(f"{'='*60}")
    
    return best_model, results, best_name, feature_importances

def save_model(model, results, best_name, feature_importances):
    joblib.dump(model, os.path.join(MODEL_DIR, "ids_model.pkl"))
    joblib.dump(FEATURE_COLS, os.path.join(MODEL_DIR, "feature_columns.pkl"))
    
    metrics = {
        'model_name': best_name,
        'timestamp': datetime.now().isoformat(),
        'metrics': results,
        'feature_importances': feature_importances
    }
    
    with open(os.path.join(MODEL_DIR, "metrics.json"), 'w') as f:
        json.dump(metrics, f, indent=2)
    
    print(f"\nModel saved to: {MODEL_DIR}/ids_model.pkl")
    print(f"Metrics saved to: {MODEL_DIR}/metrics.json")

def main():
    print("="*60)
    print("  IDS MODEL TRAINING")
    print("="*60)
    
    df = load_data()
    if df is None:
        return
    
    df_encoded, le_method, endpoint_mapping = encode_features(df)
    
    X, y = prepare_features(df_encoded)
    
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    print(f"\nTraining set: {len(X_train)} samples")
    print(f"Test set: {len(X_test)} samples")
    
    best_model, results, best_name, feature_importances = train_models(X_train, X_test, y_train, y_test)
    
    save_model(best_model, results, best_name, feature_importances)
    
    print("\n" + "="*60)
    print("  TRAINING COMPLETE")
    print("="*60)
    print("\nNext steps:")
    print("  1. Start server: node server/server.js")
    print("  2. Start dashboard: cd frontend && npm run dev")

if __name__ == "__main__":
    main()
