# AI Office

Open /admin as the verified owner, then select Open office. Both views read the same 100 latest tasks. Date windows use task creation dates in India. The role names are fictional. The CEO suggests a plan. Assign each follow-up separately. No agent has tools, business records or permission to send, publish or purchase. Approval only records a decision.

Use the normal Vite build and server start. Keep direct client Firestore access to office_private denied. Run node office.test.mjs for an isolated test. Use staging first and verify login, dashboard and mobile workflows. Revert the server revision to roll back. Existing task records stay in Firestore.

Manual mode works without provider configuration. To enable generation, set OFFICE_CHAT_URL to the trusted provider's full HTTPS chat completions endpoint, OFFICE_MODEL to a compatible model and OFFICE_API_KEY via server secret storage. Requires bearer authentication, messages and max_tokens support. Only click Generate after checking the provider, costs and brief. Avoid personal or confidential data. No automatic calls. Pause blocks new work but does not cancel requests already sent. Refresh after 90 seconds to recover interrupted tasks.

Optional OFFICE_INPUT_INR_PER_M and OFFICE_OUTPUT_INR_PER_M hold INR prices per million tokens. Estimates use returned token counts on successful drafts in view. They exclude retries, failed calls and provider-specific surcharges. Check the provider bill for actual costs.