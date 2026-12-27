const assetService = require('../services/asset');
const getAssetUnit = require("../api/getAssetUnit");
const getAssetsListByNameFromDb = require("../helpers/getAssetsListFromDb");
const getInvalidAssetResponse = require('../helpers/getInvalidAssetResponse');
const isValidAsset = require('../helpers/isValidAsset');
const { isValidRowId, isValidCursor, invalidCursor, isLastTransactionPage } = require('../helpers/pagination');

async function resolvePageAsset(asset) {
	const unit = await getAssetUnit(asset) || asset;
	return unit === 'all' || isValidAsset(unit) ? unit : null;
}

async function getAssetData(data, cb) {
	data = data || {};

	const assetData = await assetService.getAssetData(data.asset);
	assetData.testnet = !!process.env.testnet;

	cb(assetData);
}

async function loadNextPageAssetTransactions(data, cb) {
	if (!isValidCursor(data)) return cb(invalidCursor);

	const assetUnit = await resolvePageAsset(data.asset);
	if (!assetUnit) return cb(getInvalidAssetResponse());

	const transactionsData = await assetService.getAssetTransactions(assetUnit, data.lastInputsROWID, data.lastOutputsROWID);

	cb({
		transactionsData,
		end: isLastTransactionPage(transactionsData.objTransactions),
	});
}

async function loadNextPageAssetHolders(data, cb) {
	const { asset, type, offset } = data || {};
	if (type !== 'large' && type !== 'small') {
		return cb({ error: 'invalid_type', message: 'Invalid holders type', statusCode: 400 });
	}

	const start = offset === undefined || offset === null || offset === '' ? 0 : offset;
	if (!isValidRowId(start) || start > 1000) {
		return cb({ error: 'invalid_offset', message: 'Invalid offset', statusCode: 400 });
	}

	const assetUnit = await resolvePageAsset(asset);
	if (!assetUnit) return cb(getInvalidAssetResponse());

	const holders = await assetService.getAssetHolders(assetUnit, type, Number(start));

	cb({
		holders,
		end: holders.length < 100,
	});
}

async function fetchAssetNamesList(cb) {
	const assets = await getAssetsListByNameFromDb();
	const assetNames = assets.map(asset => asset.name);

	cb({ assetNames });
}

exports.getAssetData = getAssetData;
exports.loadNextPageAssetTransactions = loadNextPageAssetTransactions;
exports.loadNextPageAssetHolders = loadNextPageAssetHolders;
exports.fetchAssetNamesList = fetchAssetNamesList;
