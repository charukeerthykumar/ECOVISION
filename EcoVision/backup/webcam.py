from ultralytics import YOLO
import cv2

# Load trained model
model = YOLO(r"models/best.pt")

# Open webcam
cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("ERROR: Webcam not accessible")
    exit()

while True:
    ret, frame = cap.read()
    if not ret:
        print("Failed to grab frame")
        break

    # Run YOLO inference
    CONFIDENCE_THRESHOLD = 0.78
    results = model(frame, conf=CONFIDENCE_THRESHOLD)

    # Draw detections
    annotated_frame = results[0].plot()

    # Show output
    cv2.imshow("EcoSort - Live Detection", annotated_frame)

    # Press q to quit
    if cv2.waitKey(60) & 0xFF == ord('q'):
        break


cap.release()
cv2.destroyAllWindows()
