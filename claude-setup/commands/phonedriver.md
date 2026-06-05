# PhoneDriver — Android Phone Control via AI Vision

Control Android devices using Qwen3-VL vision-language model + ADB. Natural language tasks → visual screen analysis → automated actions.

## Location
`~/PhoneDriver/` — OminousIndustries/PhoneDriver (Apache-2.0)

## Quick Reference

```bash
# Start Web UI (Gradio at :7860)
cd ~/PhoneDriver && source phonedriver/bin/activate && python ui.py

# CLI mode
cd ~/PhoneDriver && source phonedriver/bin/activate && python phone_agent.py "Open Chrome and search for weather"

# Check connected devices
adb devices

# Get device resolution
adb shell wm size
```

## Setup (First Time)

```bash
cd ~/PhoneDriver
python -m venv phonedriver
source phonedriver/bin/activate
pip install git+https://github.com/huggingface/transformers
pip install pillow gradio qwen_vl_utils requests
```

### Device Setup
1. Enable USB debugging on Android (Settings → Developer Options)
2. Connect via USB
3. Run `adb devices` to verify
4. Auto-detect resolution in UI Settings tab, or set in `config.json`

## Configuration (`config.json`)

| Setting | Default | Notes |
|---------|---------|-------|
| `device_id` | `null` | Auto-detect first device |
| `screen_width` | `1080` | Must match device (`adb shell wm size`) |
| `screen_height` | `2340` | Must match device |
| `temperature` | `0.1` | Lower = more deterministic |
| `max_tokens` | `512` | Response length |
| `step_delay` | `1.5` | Seconds between actions |
| `max_retries` | `3` | Retry attempts |
| `use_flash_attention` | `true` | Faster inference (needs compatible GPU) |

## Models

| Model | VRAM | Best For |
|-------|------|----------|
| `Qwen/Qwen3-VL-4B-Instruct` | ~8GB | Lower resource, decent accuracy |
| `Qwen/Qwen3-VL-8B-Instruct` | ~16GB | Good balance |
| `Qwen/Qwen3-VL-30B-A3B-Instruct` | ~24GB | Best accuracy (MoE) |

Change model in `qwen_vl_agent.py` line ~50.

## How It Works

1. **Screenshot** — captures phone screen via ADB
2. **Vision Analysis** — Qwen3-VL analyzes UI elements
3. **Action Planning** — determines tap/swipe/type action
4. **Execute** — sends ADB command
5. **Loop** — repeats until task complete or max cycles

## Key Files

| File | Purpose |
|------|---------|
| `phone_agent.py` | Main agent — screenshot → analyze → act loop |
| `qwen_vl_agent.py` | Qwen3-VL model wrapper |
| `qwen_vl_utils.py` | Vision utilities |
| `ui.py` | Gradio web interface |
| `config.json` | Device + model settings |

## Example Tasks

```
"Open Chrome and search for n8n automation"
"Open Settings and enable WiFi"
"Open the camera app"
"Send a text message to John saying hello"
"Open Reddit and search for hair transplant turkey"
```

## Troubleshooting

- **Device not detected**: `adb kill-server && adb start-server`
- **Wrong tap locations**: Re-detect resolution in UI Settings tab
- **OOM errors**: Use 4B model, reduce `max_tokens`
- **Needs GPU**: 24GB VRAM recommended for 8B model

## Requirements
- Python 3.10+
- Android device with USB debugging
- ADB installed
- GPU with sufficient VRAM (24GB tested)
