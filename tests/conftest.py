"""Stop the whole run with one line on a Python the tool does not support, instead of a few unrelated-looking failures."""
import pytest

from devdraft.cli import EXIT_CONFIG_ERROR, python_too_old


def pytest_configure(config):
    msg = python_too_old()
    if msg:
        pytest.exit(msg, returncode=EXIT_CONFIG_ERROR)
