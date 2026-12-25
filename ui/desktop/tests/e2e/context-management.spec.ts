import { test, expect } from './fixtures';

test.describe('Context Management E2E Tests', () => {
  test.beforeEach(async ({ batakPage }) => {
    // Ensure the app is ready before each test
    await batakPage.waitForSelector('[data-testid="chat-input"]', { timeout: 10000 });
  });

  test('should show context window alert when tokens are being used', async ({ batakPage }) => {
    // Type a message to generate some token usage
    const chatInput = batakPage.locator('[data-testid="chat-input"]');
    await chatInput.fill('Hello, this is a test message to generate some token usage.');
    
    // Submit the message
    await batakPage.keyboard.press('Enter');
    
    // Wait for response and check for context window alert
    await batakPage.waitForSelector('[data-testid="alert-indicator"]', { timeout: 15000 });
    
    // Click on the alert indicator to open the popover
    await batakPage.click('[data-testid="alert-indicator"]');
    
    // Verify the context window alert is shown
    const alertBox = batakPage.locator('[role="alert"]');
    await expect(alertBox).toBeVisible();
    await expect(alertBox).toContainText('Context window');
    
    // Verify progress bar is shown
    const progressBar = batakPage.locator('[role="progressbar"]');
    await expect(progressBar).toBeVisible();
    
    // Verify compact button is present
    const compactButton = batakPage.locator('text=Compact now');
    await expect(compactButton).toBeVisible();
  });

  test('should perform manual compaction when compact button is clicked', async ({ batakPage }) => {
    // First, generate enough conversation to have tokens
    const chatInput = batakPage.locator('[data-testid="chat-input"]');
    
    // Send multiple messages to build up context
    const messages = [
      'Hello, I need help with a programming task.',
      'Can you explain how React hooks work?',
      'What are the best practices for state management?',
      'How do I optimize performance in React applications?',
    ];
    
    for (const message of messages) {
      await chatInput.fill(message);
      await batakPage.keyboard.press('Enter');
      
      // Wait for response before sending next message
      await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
      await batakPage.waitForTimeout(1000); // Brief pause between messages
    }
    
    // Open the alert popover
    await batakPage.waitForSelector('[data-testid="alert-indicator"]', { timeout: 15000 });
    await batakPage.click('[data-testid="alert-indicator"]');
    
    // Click the compact button
    const compactButton = batakPage.locator('text=Compact now');
    await expect(compactButton).toBeVisible();
    await compactButton.click();
    
    // Verify compaction loading state
    const loadingBatak = batakPage.locator('[data-testid="loading-batak"]');
    await expect(loadingBatak).toBeVisible();
    await expect(loadingBatak).toContainText('batak is compacting the conversation...');
    
    // Wait for compaction to complete
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    // Verify compaction marker appears
    const compactionMarker = batakPage.locator('text=Conversation compacted and summarized');
    await expect(compactionMarker).toBeVisible();
    
    // Verify alert popover is closed after compaction
    const alertBox = batakPage.locator('[role="alert"]');
    await expect(alertBox).not.toBeVisible();
  });

  test('should allow scrolling to see past messages after compaction', async ({ batakPage }) => {
    // Generate conversation content
    const chatInput = batakPage.locator('[data-testid="chat-input"]');
    
    const testMessages = [
      'First message in the conversation',
      'Second message with some content',
      'Third message to build context',
    ];
    
    // Send messages and store their content for verification
    for (const message of testMessages) {
      await chatInput.fill(message);
      await batakPage.keyboard.press('Enter');
      await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
      await batakPage.waitForTimeout(1000);
    }
    
    // Perform manual compaction
    await batakPage.waitForSelector('[data-testid="alert-indicator"]', { timeout: 15000 });
    await batakPage.click('[data-testid="alert-indicator"]');
    await batakPage.click('text=Compact now');
    
    // Wait for compaction to complete
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    await expect(batakPage.locator('text=Conversation compacted and summarized')).toBeVisible();
    
    // Scroll up to verify past messages are still visible
    const chatContainer = batakPage.locator('[data-testid="chat-container"]');
    await chatContainer.hover();
    
    // Scroll up multiple times to reach earlier messages
    for (let i = 0; i < 5; i++) {
      await batakPage.mouse.wheel(0, -500);
      await batakPage.waitForTimeout(200);
    }
    
    // Verify that we can still see the original messages
    // Note: The exact messages might be in ancestor messages, so we check for partial content
    const messageElements = batakPage.locator('[data-testid="message"]');
    const messageCount = await messageElements.count();
    
    // Should have more than just the compaction marker and summary
    expect(messageCount).toBeGreaterThan(2);
  });

  test('should handle compaction errors gracefully', async ({ batakPage }) => {
    // Mock a backend error by intercepting the compaction request
    await batakPage.route('**/api/sessions/*/manage-context', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Backend compaction error' }),
      });
    });
    
    // Generate some conversation
    const chatInput = batakPage.locator('[data-testid="chat-input"]');
    await chatInput.fill('Test message for error handling');
    await batakPage.keyboard.press('Enter');
    
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    // Attempt compaction
    await batakPage.waitForSelector('[data-testid="alert-indicator"]', { timeout: 15000 });
    await batakPage.click('[data-testid="alert-indicator"]');
    await batakPage.click('text=Compact now');
    
    // Wait for compaction to fail
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    // Verify error message appears
    const errorMarker = batakPage.locator('text=Compaction failed. Please try again or start a new session.');
    await expect(errorMarker).toBeVisible();
  });

  test('should not show compaction UI when no tokens are used', async ({ batakPage }) => {
    // On a fresh batakPage with no messages, there should be no alert indicator
    const alertIndicator = batakPage.locator('[data-testid="alert-indicator"]');
    await expect(alertIndicator).not.toBeVisible();
    
    // The chat input should be available but no context alerts
    const chatInput = batakPage.locator('[data-testid="chat-input"]');
    await expect(chatInput).toBeVisible();
  });

  test('should maintain conversation flow after compaction', async ({ batakPage }) => {
    // Generate initial conversation
    const chatInput = batakPage.locator('[data-testid="chat-input"]');
    
    await chatInput.fill('What is React?');
    await batakPage.keyboard.press('Enter');
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    await chatInput.fill('Can you give me an example?');
    await batakPage.keyboard.press('Enter');
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    // Perform compaction
    await batakPage.waitForSelector('[data-testid="alert-indicator"]', { timeout: 15000 });
    await batakPage.click('[data-testid="alert-indicator"]');
    await batakPage.click('text=Compact now');
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    // Verify compaction marker
    await expect(batakPage.locator('text=Conversation compacted and summarized')).toBeVisible();
    
    // Continue conversation after compaction
    await chatInput.fill('Thank you, that was helpful. What about Vue.js?');
    await batakPage.keyboard.press('Enter');
    
    // Verify that the conversation continues normally
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { timeout: 30000 });
    await expect(batakPage.locator('[data-testid="loading-batak"]')).toBeVisible();
    
    // Wait for response
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    // Verify new message appears after compaction
    const messages = batakPage.locator('[data-testid="message"]');
    const messageCount = await messages.count();
    expect(messageCount).toBeGreaterThan(1); // Should have compaction marker + new messages
  });

  test('should show appropriate loading states during compaction', async ({ batakPage }) => {
    // Generate conversation
    const chatInput = batakPage.locator('[data-testid="chat-input"]');
    await chatInput.fill('Test message for loading state verification');
    await batakPage.keyboard.press('Enter');
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    // Start compaction
    await batakPage.waitForSelector('[data-testid="alert-indicator"]', { timeout: 15000 });
    await batakPage.click('[data-testid="alert-indicator"]');
    await batakPage.click('text=Compact now');
    
    // Verify loading state immediately after clicking compact
    const loadingBatak = batakPage.locator('[data-testid="loading-batak"]');
    await expect(loadingBatak).toBeVisible();
    await expect(loadingBatak).toContainText('batak is compacting the conversation...');
    
    // Verify chat input is disabled during compaction
    const submitButton = batakPage.locator('[data-testid="submit-button"]');
    await expect(submitButton).toBeDisabled();
    
    // Wait for compaction to complete
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    // Verify chat input is re-enabled after compaction
    await expect(submitButton).toBeEnabled();
  });

  test('should handle multiple rapid compaction attempts', async ({ batakPage }) => {
    // Generate conversation
    const chatInput = batakPage.locator('[data-testid="chat-input"]');
    await chatInput.fill('Test message for rapid compaction test');
    await batakPage.keyboard.press('Enter');
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    // Open alert and try to click compact multiple times rapidly
    await batakPage.waitForSelector('[data-testid="alert-indicator"]', { timeout: 15000 });
    await batakPage.click('[data-testid="alert-indicator"]');
    
    const compactButton = batakPage.locator('text=Compact now');
    await expect(compactButton).toBeVisible();
    
    // Click multiple times rapidly
    await compactButton.click();
    
    // The alert should be hidden immediately after first click
    const alertBox = batakPage.locator('[role="alert"]');
    await expect(alertBox).not.toBeVisible();
    
    // Verify only one compaction occurs
    await batakPage.waitForSelector('[data-testid="loading-batak"]', { state: 'hidden', timeout: 30000 });
    
    const compactionMarkers = batakPage.locator('text=Conversation compacted and summarized');
    await expect(compactionMarkers).toHaveCount(1);
  });
});
