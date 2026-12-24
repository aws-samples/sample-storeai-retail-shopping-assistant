"""Regression tests for the trusted-operator kiosk model."""

from app.prompts import build_system_prompt
from app.state import initial_state


def test_prompt_calls_phone_lookup_customer_selection() -> None:
    prompt = build_system_prompt(initial_state("test-no-customer"))

    assert "CUSTOMER SELECTION" in prompt
    assert "phone number selects a demo customer record" in prompt
    assert "Do not call this authentication, verification, or sign-in" in prompt


def test_prompt_labels_customer_context_as_operator_selected() -> None:
    state = initial_state("test-selected-customer")
    state["customer_id"] = "CUST-TEST"
    state["customer_name"] = "Demo Shopper"

    prompt = build_system_prompt(state)

    assert "Operator selected customer Demo Shopper" in prompt
    assert "Customer Demo Shopper is signed in" not in prompt


def test_every_mode_uses_customer_selection_language() -> None:
    for mode in ("standard", "booth_shopping", "booth_tryon"):
        state = initial_state(f"test-{mode}", mode)
        prompt = build_system_prompt(state)

        assert "CUSTOMER SELECTION" in prompt
        assert "SIGN-IN (required" not in prompt
        assert "sign them in" not in prompt


def test_selected_customer_id_is_preserved_in_prompt() -> None:
    state = initial_state("test-customer-id", "booth_tryon")
    state["customer_id"] = "CUST-ABC123"
    state["customer_name"] = "Test Customer"

    prompt = build_system_prompt(state)

    assert "customer_id: CUST-ABC123" in prompt
    assert "Operator selected customer Test Customer" in prompt
