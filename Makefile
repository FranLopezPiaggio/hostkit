.PHONY: gates

gates:
	npm run lint
	npm run typecheck
	npm test
