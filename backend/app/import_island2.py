"""Import Island 2 content. Run with: python -m backend.app.import_island2"""

from .import_island_content import import_island


if __name__ == "__main__":
    raise SystemExit(import_island(2))
