# Generate Image — Smart Pipeline

Trigger the smart image generation pipeline for ModelAI personas.

## Usage
```
/gen arya 2                    # 2 images for Arya
/gen mia 1 bonniehartxo        # 1 Mia image from bonniehartxo scenes
/gen arya 1 --scene-id 937     # Specific scene
/gen mia 3 --category gym      # Category filter
```

## Instructions

Parse the arguments from: $ARGUMENTS

Run the smart pipeline:
```bash
cd ~/n8n-workspace/projects/ModelAI-Agency/scripts/adspower
python3 smart_pipeline.py [parsed args]
```

Argument mapping:
- First word = `--persona` (arya, mia, isla)
- Second word (number) = `--count`
- Third word (if not --flag) = `--source`
- Pass through any `--scene-id`, `--category`, `--dry-run` flags directly

If no arguments given, default to `--persona arya --count 1`.

After running, report the results. If image failed or got low QC, suggest trying a different scene or source.
