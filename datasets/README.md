# EcoVision dataset

## Training dataset identified in the project notebook

The training notebook (`notebooks/EcoVision.ipynb`) identifies the dataset archive as:

`trashnet-materials.v3i.yolov8.zip`

The notebook extracts that archive and passes its `data.yaml` to Ultralytics YOLOv8. The matching dataset reference recorded in `data.yaml` is:

- **Publisher/workspace:** `trash-classifier-wahrj`
- **Project:** `trashnet-materials`
- **Version:** `3`
- **Format:** YOLOv8
- **License recorded in metadata:** CC BY 4.0
- **Dataset page:** https://universe.roboflow.com/trash-classifier-wahrj/trashnet-materials/dataset/3

The seven class names recorded in the model configuration are `cardboard`, `glass`, `kitchen waste`, `metal`, `paper`, `plastic`, and `rubber`.

> The dataset archive and image/label folders were not included in the source ZIP reviewed for this project. The reference above is taken from the notebook and YAML metadata; it does not mean the dataset has been recovered or independently verified.

## Restore the dataset locally

1. Open the dataset page linked above and download **version 3** in **YOLOv8** format, subject to the dataset's current access and licensing terms.
2. Extract the archive into the EcoVision project root (the same directory that contains `backend/`, `models/`, and `datasets/`).
3. Confirm that the following paths exist:

   ```text
   EcoVision/
   ├── train/images/
   ├── train/labels/
   ├── valid/images/
   ├── valid/labels/
   ├── test/images/
   ├── test/labels/
   └── datasets/data.yaml
   ```

4. The checked-in `datasets/data.yaml` expects those paths relative to its own directory (`../train/images`, `../valid/images`, and `../test/images`). If the downloaded archive uses a different folder structure, update the paths in a separate local copy of the YAML before training/evaluation.
5. Do not commit the dataset archive or large image folders to Git unless repository size and dataset redistribution permissions have been checked. Keep the dataset license/attribution with any redistributed copy.

## Evaluation guidance

Use the recovered, labelled **test** split for final evaluation. Do not report training metrics as independent test performance. Keep validation and test splits separate, and record the dataset version, model weights checksum, evaluation command, and resulting metrics so results can be reproduced.
