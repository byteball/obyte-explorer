const addressService = require('../services/address');
const getInvalidAssetResponse = require('../helpers/getInvalidAssetResponse');
const { isValidAddressAnyCase } = require('ocore/validation_utils');
const { isValidCursor, invalidCursor, isLastTransactionPage } = require('../helpers/pagination');

function normalizeParams(data) {
	if (!isValidAddressAnyCase(data.address)) {
		return { error: 'invalid_address', message: 'Invalid address', statusCode: 400 };
	}

	const asset = data.asset || data.filter?.asset;
	if (asset !== undefined && typeof asset !== 'string') {
		return getInvalidAssetResponse();
	}

	return { filter: { asset } };
}

async function getAddressData(data, cb) {
	data = data || {};

	const normalized = normalizeParams(data);
	if (normalized.error) {
		return cb(normalized);
	}

	const {
		objTransactions,
		unspent,
		objBalances,
		objAddressAssets,
		end,
		definition,
		definitionUnit,
		definitionTimestamp,
		newLastInputsROWID,
		newLastOutputsROWID,
		storage_size,
		objStateVars,
		arrAaResponses,
		arrAasFromTemplate,
		unitAssets,
		baseAaDefinition,
		tpsFeesBalance
	} = await addressService.getAddressInfo(data.address, normalized.filter);

	if (!objTransactions && !definition) {
		return cb({ notFound: true });
	}

	cb({
		address: data.address,
		objTransactions: objTransactions,
		unspent: unspent,
		objBalances: objBalances,
		objAddressAssets: objAddressAssets,
		end: end,
		definition: definition,
		definitionUnit,
		definitionTimestamp,
		newLastInputsROWID,
		newLastOutputsROWID,
		storage_size: storage_size,
		objStateVars: objStateVars,
		arrAaResponses: arrAaResponses,
		arrAasFromTemplate: arrAasFromTemplate,
		unitAssets,
		...(baseAaDefinition ? { baseAaDefinition } : {}),
		tpsFeesBalance,
		testnet: !!process.env.testnet
	});
}

async function loadNextPageAddressTransactions(data, cb) {
	if (!isValidCursor(data)) return cb(invalidCursor);

	const normalized = normalizeParams(data);
	if (normalized.error) {
		return cb(normalized);
	}

	const {
		objTransactions,
		newLastInputsROWID,
		newLastOutputsROWID,
		unitAssets,
	} = await addressService.getAddressTransactions(data.address, data.lastInputsROWID, data.lastOutputsROWID, normalized.filter);

	cb({
		address: data.address,
		objTransactions: objTransactions,
		end: isLastTransactionPage(objTransactions),
		newLastInputsROWID,
		newLastOutputsROWID,
		unitAssets,
	});
}

exports.getAddressData = getAddressData;
exports.loadNextPageAddressTransactions = loadNextPageAddressTransactions;
