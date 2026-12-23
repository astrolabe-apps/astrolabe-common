# Change Log - @astroapps/evaluator

This log was last generated on Wed, 23 Dec 2026 22:33:31 GMT and should not be manually modified.

## 6.3.2
Wed, 23 Dec 2026 22:33:31 GMT

### Patches

- Fix printExpr dropping brackets so printed expressions parse back unchanged: bracket let and lambda expressions used as operands, give ?? its own precedence below or, bracket comparisons nested in comparisons, and bracket the right operand of '.'. Unary ! and - now print as !x and -x.

## 6.3.1
Mon, 30 Nov 2026 22:55:44 GMT

### Patches

- Update rimraf dependency from 3.0.2 to 6.1.4. For consistency with other Astrolabe packages and to remove dependency on deprecated rimraf versions.

## 6.3.0
Wed, 07 Oct 2026 22:45:36 GMT

### Minor changes

- Report circular let references as errors instead of overflowing the stack, add freeVariables, and make let type checking order independent

