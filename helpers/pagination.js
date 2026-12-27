const MAX_ROWID = 9223372036854775807n;

function isValidRowId(value) {
	if (typeof value === 'string') return /^\d{1,19}$/.test(value) && BigInt(value) <= MAX_ROWID;
	return Number.isSafeInteger(value) && value >= 0;
}

function isValidCursor(data) {
	return isValidRowId(data?.lastInputsROWID) && isValidRowId(data?.lastOutputsROWID);
}

function isLastTransactionPage(transactions) {
	return !transactions || Object.keys(transactions).length < 5;
}

const invalidCursor = { error: 'invalid_cursor', message: 'Invalid cursor', statusCode: 400 };

module.exports = { isValidRowId, isValidCursor, invalidCursor, isLastTransactionPage };
