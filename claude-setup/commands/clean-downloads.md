# Clean Downloads — Organize ~/Downloads by file type

Sort loose files in ~/Downloads into categorized subfolders.

## Instructions

Run the downloads organizer:

```bash
python3 ~/project-management-agent/organize_downloads.py
```

### Categories
| Folder | Extensions |
|--------|-----------|
| Images | .jpg .jpeg .png .gif .bmp .tiff .webp .svg |
| Videos | .mp4 .mov .avi .mkv .flv .wmv |
| Documents | .pdf .doc .docx .xls .xlsx .ppt .pptx .txt .md .csv .json .epub |
| Archives | .zip .rar .7z .tar .gz .bz2 |
| Installers | .dmg .pkg .iso .exe .msi |
| Audio | .mp3 .wav .flac .aac .m4a |
| Misc | Everything else |

### Other Available Tools
| Command | What It Does |
|---------|-------------|
| `python3 ~/project-management-agent/organize_bookmarks.py` | Organize browser bookmarks |
| `python3 ~/project-management-agent/analyze_images.py` | AI-analyze images |
| `python3 ~/project-management-agent/rename_images.py` | Smart rename images by content |
| `bash ~/project-management-agent/delete_old_files.sh` | Clean up old files |

Show what's currently in Downloads first, then run the organizer. Report what was moved.
