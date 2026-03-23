import { describe, it, expect, beforeEach, vi } from "vitest";
import { useHistoryStore } from "../store";

describe("useHistoryStore", () => {
  beforeEach(() => {
    // Reset store manually if needed, but Zustand stores persist in-memory across tests in Vitest unless isolation is used effectively.
    // However, for this simple store, we can just clear the items.
    useHistoryStore.setState({ items: [] });
  });

  it("should initialize with an empty list", () => {
    const state = useHistoryStore.getState();
    expect(state.items).toEqual([]);
  });

  it("should add an item to the history", () => {
    const testItem = {
      tool: "merge-pdf" as const,
      name: "test.pdf",
      size: 1024,
    };

    useHistoryStore.getState().addItem(testItem);
    
    const state = useHistoryStore.getState();
    expect(state.items).toHaveLength(1);
    expect(state.items[0]).toMatchObject({
      ...testItem,
      id: expect.any(String),
      timestamp: expect.any(Number),
    });
  });

  it("should limit history to 50 items", () => {
    const store = useHistoryStore.getState();
    
    // Add 55 items
    for (let i = 0; i < 55; i++) {
       store.addItem({ tool: "split-pdf", name: `doc${i}.pdf`, size: 100 });
    }

    const state = useHistoryStore.getState();
    expect(state.items).toHaveLength(50);
    // Should keep the MOST RECENT items (added last)
    expect(state.items[0].name).toBe("doc54.pdf");
  });
});
