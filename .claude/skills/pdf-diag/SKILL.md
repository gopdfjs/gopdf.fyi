---
name: Analyze PDF Diagnostics
description: Use the CLI to safely analyze and diagnose structural details of a PDF without writing manual scripts.
---
# Instructions
When a user asks you to analyze or diagnose a single PDF, NEVER write a manual script with `pdf-lib`.

1. Run the CLI tool located at `@gopdf/pdf-cli`.
2. Bash exact command: `node /Volumes/ORICO/ws/prj/systembug/ilovepdf/packages/pdf-cli/dist/index.mjs <absolute_path_to_pdf>`
3. Return the exact stdout metrics back to the user, particularly noting nested Form XObjects, Images, and raw image stream sizes.
