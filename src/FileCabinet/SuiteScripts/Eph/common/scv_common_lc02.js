/**
 * Nội dung: LC02 - Landed Cost Allocation
 * Key:
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init, create file. FDD LC02 - Landed Cost Allocation, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjb1b)
 *  26 Nov 2026         Huy Pham                FDD Request No.5, No.6: ghi chú chia 100 của Import Duty/SST Rate, bỏ Allocated Amount của Landed Cost Document
 *  03 Dec 2026         Huy Pham                FDD Request No.10 - No.12: bỏ check thiếu Import Duty Rate/SST Rate trên mọi line, chỉ check khi SS01 có Allocation Method = importduty/sst (cùng Container No)
 *  09 Dec 2026         Huy Pham                FDD Request No.13, No.14: công thức importduty/sst = (Line IR(M) + Σ LC(line, Component)) * Rate, Component lấy theo Allocation Method, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjb1b?comment=1300230000123556)
 */
define(['N/query', 'N/record', 'N/file', 'N/search',
	'../cons/scv_cons_format.js',
	'../cons/scv_cons_datastore.js',
	'../cons/scv_cons_search_lc02_01.js',
	'../cons/scv_cons_search_lc02_02.js',
	'../cons/scv_cons_search_lc02_03.js',
	'../cons/scv_cons_lc_application.js',
	'../cons/scv_cons_lc_action.js',
	'../cons/scv_cons_landed_cost_allo_method.js',
],
(query, record, file, search,
	constFormat,
	constDataStore,
	searchLC0201,
	searchLC0202,
	searchLC0203,
	constLCApplication,
	constLCAction,
	constLCAlloMethod
) => {
	const SUBLIST_ITEM = "item";
	const SUBLIST_LANDED_COST = "landedcostdata";
	const ROUND_PRECISION = 2;
	const MAX_VALUES_FILTER = 1000;
	const MAX_ROWS_PER_JOB = 100;

	/**
	 * Thứ tự tính: (m3, value, quantity) -> importduty -> sst
	 * Vì Line IR(CV) dùng kết quả của nhóm 1, Line IR(ID) dùng kết quả của importduty
	 */
	const MethodPhases = [
		["M3", "Value", "Quantity"],
		["ImportDuty"],
		["SST"],
	];

	/**
	 * Cost Category đang được khai báo ở Landed Cost Category (customrecord_scv_lc_cate)
	 * @returns [{id, name}]
	 */
	const getDataCostCategory = () =>{
		let arrResult = query.runSuiteQL({
			query: `SELECT DISTINCT custrecord_scv_lcc_cost_cate AS id,
					BUILTIN.DF(custrecord_scv_lcc_cost_cate) AS name
				FROM customrecord_scv_lc_cate
				WHERE isinactive = 'F' AND custrecord_scv_lcc_cost_cate IS NOT NULL`
		}).asMappedResults();

		arrResult.sort((a, b) => (a.name || "").localeCompare(b.name || ""));

		return arrResult;
	}

	/**
	 * Tab 2: lấy line Item Receipt theo Container No của các line Landed Cost Document được chọn, sau đó tính Allocated Amount
	 * @param {Object} _params : custpage_subsidiary
	 * @param {Array} _arrLCDoc : [{key, cont_no, cost_cate, allo_method, allo_method_display, amt}]
	 */
	const getDataAllocation = (_params, _arrLCDoc = []) =>{
		let objRes = {arrIRLine: [], arrLCDoc: _arrLCDoc, isMissingRate: false};

		let arrContNo = [...new Set(_arrLCDoc.map(_objLCDoc => _objLCDoc.cont_no).filter(_contNo => !!_contNo))];
		if(arrContNo.length == 0) return objRes;

		objRes.arrIRLine = getDataItemReceiptLine(_params, arrContNo);

		setRateOfItemReceiptLine(objRes.arrIRLine);

		setMissingRateOfItemReceiptLine(objRes.arrIRLine, _arrLCDoc);

		objRes.isMissingRate = objRes.arrIRLine.some(_objLine => _objLine.is_missing_rate);

		//Có line thiếu Import Duty Rate/SST Rate thì không tính Allocated Amount
		if(!objRes.isMissingRate){
			calcAllocation(objRes.arrIRLine, _arrLCDoc);
		}

		return objRes;
	}

	const getDataItemReceiptLine = (_params, _arrContNo) =>{
		let arrResult = [];

		let arrContNo = [..._arrContNo];
		while(arrContNo.length > 0){
			arrResult = arrResult.concat(searchLC0203.getDataSource({
				custpage_subsidiary: _params.custpage_subsidiary,
				cont_no: arrContNo.splice(0, MAX_VALUES_FILTER),
			}));
		}

		return arrResult;
	}

	const parseRate = (_value) =>{
		if(_value === undefined || _value === null || _value === "") return null;

		return isNaN(_value * 1) ? null : _value * 1;
	}

	/**
	 * Import Duty Rate, SST Rate (%) của HS Code (customrecord_boc_hscode)
	 * @returns {Object} key là id của HS Code: {importduty, sst}
	 */
	const getDataRateOfHSCode = (_arrHSCode = []) =>{
		let objResult = {};

		let arrHSCode = [...new Set(_arrHSCode.map(_hsCode => _hsCode * 1).filter(_hsCode => !!_hsCode))];

		while(arrHSCode.length > 0){
			let resultSQL = query.runSuiteQL({
				query: `SELECT id, custrecord_boc_hscode_importduty AS importduty, custrecord_boc_hscode_sstrate AS sst
					FROM customrecord_boc_hscode
					WHERE id IN (${arrHSCode.splice(0, MAX_VALUES_FILTER).join(",")})`
			}).asMappedResults();

			resultSQL.forEach(_objRes => {
				objResult[_objRes.id] = _objRes;
			});
		}

		return objResult;
	}

	/**
	 * Import Duty Rate, SST Rate lấy theo HS Code của line: SS03 Cột <17.hs_code>
	 * Trên HS Code người dùng nhập số chưa chia 100 (vd: 5 = 5%) => chia 100 tại đây, công thức tính dùng trực tiếp (FDD Request No.5)
	 * Line không có HS Code hoặc HS Code không có rate => rate = null (check thiếu rate tại setMissingRateOfItemReceiptLine)
	 */
	const setRateOfItemReceiptLine = (_arrIRLine) =>{
		let objRateOfHSCode = getDataRateOfHSCode(_arrIRLine.map(_objLine => _objLine._17_hs_code));

		_arrIRLine.forEach(_objLine => {
			let objRate = objRateOfHSCode[_objLine._17_hs_code];

			let importduty = parseRate(objRate?.importduty);
			let sst = parseRate(objRate?.sst);

			_objLine.importduty = importduty === null ? null : importduty / 100;
			_objLine.sst = sst === null ? null : sst / 100;
		});

		return _arrIRLine;
	}

	/**
	 * FDD Request No.10: không còn check thiếu 1 trong 2 rate trên mọi line
	 * FDD Request No.11: SS01 có line Allocation Method = importduty mà line IR (cùng Container No) không có Import Duty Rate => is_missing_rate = true
	 * FDD Request No.12: SS01 có line Allocation Method = sst mà line IR (cùng Container No) không có SST Rate => is_missing_rate = true
	 * Phân bổ theo group Container No nên chỉ xét các line Landed Cost Document có cùng Container No với line IR
	 * @param {Array} _arrIRLine : đã có importduty, sst (setRateOfItemReceiptLine)
	 * @param {Array} _arrLCDoc : [{cont_no, allo_method, allo_method_display}]
	 */
	const setMissingRateOfItemReceiptLine = (_arrIRLine, _arrLCDoc = []) =>{
		let objMethodOfContNo = {};
		_arrLCDoc.forEach(_objLCDoc => {
			if(!objMethodOfContNo[_objLCDoc.cont_no]){
				objMethodOfContNo[_objLCDoc.cont_no] = new Set();
			}

			objMethodOfContNo[_objLCDoc.cont_no].add(getMethodKey(_objLCDoc.allo_method, _objLCDoc.allo_method_display));
		});

		_arrIRLine.forEach(_objLine => {
			let setMethodKey = objMethodOfContNo[_objLine._7_cont_no];

			_objLine.is_missing_rate = !!setMethodKey && (
				(setMethodKey.has("ImportDuty") && _objLine.importduty === null)
				|| (setMethodKey.has("SST") && _objLine.sst === null)
			);
		});

		return _arrIRLine;
	}

	/**
	 * @returns key của constLCAlloMethod.Records (M3, Value, Quantity, SST, ImportDuty)
	 */
	const getMethodKey = (_id, _display) =>{
		const Method = constLCAlloMethod.Records;
		const normalize = (_value) => (_value ?? "").toString().toLowerCase().replace(/[^a-z0-9]/g, "");

		let name = normalize(_display);

		let key = Object.keys(Method).find(_key => !!name && normalize(Method[_key].NAME) == name);
		if(!key){
			key = Object.keys(Method).find(_key => Method[_key].ID == _id);
		}

		return key || "";
	}

	/**
	 * Line IR (V) = SS03 Cột <11.ttl_cbm>, Line IR (M) = SS03 Cột <13.amt>, Line IR (Q) = SS03 Cột <10.qty>
	 * FDD Request No.13, No.14: importduty/sst = (Line IR(M) + Σ LC(line, Component)) * Rate
	 * _objLine.importduty, _objLine.sst: đã chia 100 tại setRateOfItemReceiptLine
	 * @param {Array} _arrComponent : id Cost Category trong Components của Allocation Method (getDataComponentOfMethod)
	 */
	const getWeightOfLine = (_objLine, _methodKey, _arrComponent = []) =>{
		let baseValue = (_objLine._13_amt * 1 || 0) + getAmountComponentOfLine(_objLine, _arrComponent);

		switch(_methodKey){
			case "M3": return _objLine._11_ttl_cbm * 1 || 0;
			case "Value": return _objLine._13_amt * 1 || 0;
			case "Quantity": return _objLine._10_qty * 1 || 0;
			case "ImportDuty": return baseValue * (_objLine.importduty || 0);
			case "SST": return baseValue * (_objLine.sst || 0);
		}

		return 0;
	}

	/**
	 * Σ LC(line, Component): tổng Allocated Amount đã tính trên line của các Cost Category trùng với Components của Allocation Method
	 * Allocated Amount tính theo thứ tự MethodPhases => Component là Cost Category của phase trước đã có số
	 */
	const getAmountComponentOfLine = (_objLine, _arrComponent = []) =>{
		return [...new Set(_arrComponent)].reduce((_total, _costCate) => _total + (_objLine.allocated[_costCate] || 0), 0);
	}

	/**
	 * Components ({custrecord_scv_lcam_component}) của Landed Cost Allocation Method
	 * @param {Array} _arrMethod : id Allocation Method (SS01 Cột <10.allo_method>)
	 * @returns {Object} key là id Allocation Method: [id Cost Category]
	 */
	const getDataComponentOfMethod = (_arrMethod = []) =>{
		let objResult = {};

		[...new Set(_arrMethod.filter(_method => !!_method))].forEach(_method => {
			let objRes = search.lookupFields({type: constLCAlloMethod.TYPE, id: _method, columns: ["custrecord_scv_lcam_component"]});

			objResult[_method] = (objRes.custrecord_scv_lcam_component || []).map(_objComponent => _objComponent.value);
		});

		return objResult;
	}

	/**
	 * Phân bổ theo group Container No, kết quả ghi vào _objLine.allocated[cost_cate]
	 * Chênh lệch làm tròn được cộng vào line cuối cùng (có phân bổ) trong group Container No
	 */
	const calcAllocation = (_arrIRLine, _arrLCDoc) =>{
		_arrIRLine.forEach(_objLine => {
			_objLine.allocated = {};
			_objLine.ttl_custom_value = 0;
			_objLine.ttl_import_duty = 0;
		});

		_arrLCDoc.forEach(_objLCDoc => {
			_objLCDoc.method_key = getMethodKey(_objLCDoc.allo_method, _objLCDoc.allo_method_display);
		});

		//FDD Request No.13, No.14: Components của Allocation Method importduty/sst
		let objComponentOfMethod = getDataComponentOfMethod(_arrLCDoc
			.filter(_objLCDoc => ["ImportDuty", "SST"].includes(_objLCDoc.method_key))
			.map(_objLCDoc => _objLCDoc.allo_method));

		_arrLCDoc.forEach(_objLCDoc => {
			_objLCDoc.components = objComponentOfMethod[_objLCDoc.allo_method] || [];
		});

		let arrContNo = [...new Set(_arrLCDoc.map(_objLCDoc => _objLCDoc.cont_no))];

		arrContNo.forEach(_contNo => {
			let arrLine = _arrIRLine.filter(_objLine => _objLine._7_cont_no == _contNo);
			if(arrLine.length == 0) return;

			MethodPhases.forEach(_arrMethodKey => {
				_arrLCDoc.forEach(_objLCDoc => {
					if(_objLCDoc.cont_no != _contNo || !_arrMethodKey.includes(_objLCDoc.method_key)) return;

					calcAllocationOfLCDoc(_objLCDoc, arrLine);
				});
			});
		});

		return _arrIRLine;
	}

	const calcAllocationOfLCDoc = (_objLCDoc, _arrLine) =>{
		let amt = _objLCDoc.amt * 1 || 0;
		if(!amt) return;

		let arrWeight = _arrLine.map(_objLine => getWeightOfLine(_objLine, _objLCDoc.method_key, _objLCDoc.components));

		let totalWeight = arrWeight.reduce((_total, _weight) => _total + _weight, 0);
		if(!totalWeight) return;

		let totalActual = 0, idxLast = -1;

		let arrAmount = arrWeight.map((_weight, _index) => {
			if(!_weight) return 0;

			let amount = constFormat.roundNumber(amt * _weight / totalWeight, ROUND_PRECISION);
			totalActual = constFormat.roundNumber(totalActual + amount, ROUND_PRECISION);
			idxLast = _index;

			return amount;
		});

		//Quy tắc xử lý chênh lệch
		arrAmount[idxLast] = constFormat.roundNumber(arrAmount[idxLast] + amt - totalActual, ROUND_PRECISION);

		_arrLine.forEach((_objLine, _index) => {
			if(!arrWeight[_index]) return;

			let amount = arrAmount[_index];
			let costCate = _objLCDoc.cost_cate;

			_objLine.allocated[costCate] = constFormat.roundNumber((_objLine.allocated[costCate] || 0) + amount, ROUND_PRECISION);

			if(MethodPhases[0].includes(_objLCDoc.method_key)){
				_objLine.ttl_custom_value = constFormat.roundNumber(_objLine.ttl_custom_value + amount, ROUND_PRECISION);
			}
			else if(_objLCDoc.method_key == "ImportDuty"){
				_objLine.ttl_import_duty = constFormat.roundNumber(_objLine.ttl_import_duty + amount, ROUND_PRECISION);
			}
		});
	}

	/**
	 * Data Submit có thể rất lớn => lưu file JSON, Queue Job/Map Reduce chỉ truyền id của file
	 * @param {Object} _dataSubmit : {custpage_subsidiary, lcDocs: [{id, cont_no, cost_cate, allo_method, vendor}]}
	 * @returns id của file
	 */
	const createFileSubmit = (_dataSubmit) =>{
		let key = "LC02_" + Date.now();

		constDataStore.setDataStore(key, _dataSubmit);

		return constDataStore.saveDataStoreFile({
			key: key,
			folderName: constDataStore.RECORDS.Folder.Temporary.NAME,
			fileName: key + ".json",
			N_file: file
		});
	}

	const getDataFileSubmit = (_fileId) =>{
		if(!_fileId){
			throw new Error("Missing file id of data submit.");
		}

		//loadDataStoreFile trả về "" khi không load/parse được file
		let dataSubmit = constDataStore.loadDataStoreFile({id: _fileId, N_file: file});
		if(!dataSubmit){
			throw new Error("Can not load file of data submit: " + _fileId);
		}

		return dataSubmit;
	}

	const getKeyOfLCDoc = (_id, _contNo, _costCate, _alloMethod, _vendor) =>{
		return [_id, _contNo, _costCate, _alloMethod, _vendor ?? ""].join("|");
	}

	/**
	 * Lấy lại số liệu SS01 của các line Landed Cost Document được chọn (không dùng số liệu từ client)
	 * @param {Array} _arrSelected : [{id, cont_no, cost_cate, allo_method, vendor}]
	 */
	const getDataLCDocSelected = (_params, _arrSelected = []) =>{
		let arrId = [...new Set(_arrSelected.map(_objSelected => _objSelected.id * 1).filter(_id => !!_id))];

		let arrDataSource = [];
		while(arrId.length > 0){
			arrDataSource = arrDataSource.concat(searchLC0201.getDataSource({
				custpage_subsidiary: _params.custpage_subsidiary,
				internalid: arrId.splice(0, MAX_VALUES_FILTER),
			}));
		}

		let setKeySelected = new Set(_arrSelected.map(_objSelected => getKeyOfLCDoc(
			_objSelected.id, _objSelected.cont_no, _objSelected.cost_cate, _objSelected.allo_method, _objSelected.vendor
		)));

		return arrDataSource.filter(_objRes => setKeySelected.has(getKeyOfLCDoc(
			_objRes._1_id, _objRes._7_cont_no, _objRes._9_cost_cate, _objRes._10_allo_method, _objRes._4_vendor
		))).map(_objRes => ({
			id: _objRes._1_id,
			cont_no: _objRes._7_cont_no,
			cost_cate: _objRes._9_cost_cate,
			allo_method: _objRes._10_allo_method,
			allo_method_display: _objRes._10_allo_method_display,
			amt: _objRes._12_amt,
		}));
	}

	const getActionByClosePeriod = (_closePeriod) =>{
		const Action = constLCAction.Records;

		return _closePeriod == "T" ? Action.Adjust.ID : Action.Actual.ID;
	}

	/**
	 * Data cho job Submit: tính lại phân bổ, tách theo từng Item Receipt, mỗi phần tử tối đa MAX_ROWS_PER_JOB dòng
	 * Allocated Amount = null thì không submit
	 * @param {Object} _params
	 * @param {String} _params.custpage_subsidiary
	 * @param {Array} _params.lcDocs : [{id, cont_no, cost_cate, allo_method, vendor}]
	 * @returns {arrData: [{subsidiary, item_receipt, tranid, close_period, cost_cates, rows}], isMissingRate, countLCDoc, countItemReceipt}
	 */
	const getDataSubmit = (_params) =>{
		let objRes = {arrData: [], isMissingRate: false, countLCDoc: 0, countItemReceipt: 0, countRow: 0};

		let arrLCDoc = getDataLCDocSelected(_params, _params.lcDocs);
		objRes.countLCDoc = arrLCDoc.length;

		let objAllocation = getDataAllocation(_params, arrLCDoc);
		objRes.isMissingRate = objAllocation.isMissingRate;
		if(objRes.isMissingRate) return objRes;

		let arrIRLine = objAllocation.arrIRLine;
		let arrItemReceipt = [...new Set(arrIRLine.map(_objLine => _objLine._1_id))];

		arrItemReceipt.forEach(_itemReceipt => {
			let arrLine = arrIRLine.filter(_objLine => _objLine._1_id == _itemReceipt);

			let rows = [];
			arrLine.forEach(_objLine => {
				Object.keys(_objLine.allocated || {}).forEach(_costCate => {
					let amount = _objLine.allocated[_costCate];
					if(amount === null || amount === undefined) return;

					rows.push({
						line: _objLine._14_line,
						item: _objLine._8_item,
						cost_cate: _costCate,
						amt: amount,
						loc: _objLine._15_id_loc,
						cont_no: _objLine._7_cont_no,
					});
				});
			});
			if(rows.length == 0) return;

			objRes.countItemReceipt++;
			objRes.countRow += rows.length;

			let costCates = [...new Set(rows.map(_objRow => _objRow.cost_cate))];

			while(rows.length > 0){
				objRes.arrData.push({
					subsidiary: _params.custpage_subsidiary,
					item_receipt: _itemReceipt,
					tranid: arrLine[0]._2_number,
					close_period: arrLine[0]._16_close_period,
					cost_cates: costCates,
					rows: rows.splice(0, MAX_ROWS_PER_JOB),
				});
			}
		});

		return objRes;
	}

	/**
	 * Xử lý trực tiếp data của getDataSubmit (dùng khi ít data, không qua Map/Reduce)
	 * B1: tạo/cập nhật Landed Cost Application; B2: action = actual => cập nhật Landed Cost vào Item Receipt
	 * Item Receipt bị lỗi không làm dừng các Item Receipt khác
	 * @returns {Array} danh sách lỗi theo Item Receipt
	 */
	const processDataSubmit = (_arrData = []) =>{
		let arrError = [];
		let arrItemReceiptError = [];
		let arrItemReceiptDone = [];

		_arrData.forEach(_objData => {
			if(arrItemReceiptError.includes(_objData.item_receipt)) return;

			try{
				setLCApplication({
					subsidiary: _objData.subsidiary,
					item_receipt: _objData.item_receipt,
					action: getActionByClosePeriod(_objData.close_period),
					rows: _objData.rows,
				});
			}
			catch(err){
				log.error("ERROR: processDataSubmit-setLCApplication - " + _objData.item_receipt, err);

				arrItemReceiptError.push(_objData.item_receipt);
				arrError.push(`${_objData.tranid}: ${err.message || err.toString()}`);
			}
		});

		_arrData.forEach(_objData => {
			if(arrItemReceiptError.includes(_objData.item_receipt) || arrItemReceiptDone.includes(_objData.item_receipt)) return;
			arrItemReceiptDone.push(_objData.item_receipt);

			if(getActionByClosePeriod(_objData.close_period) != constLCAction.Records.Actual.ID) return;

			try{
				setLandedCostToItemReceipt(_objData.item_receipt, _objData.cost_cates);
			}
			catch(err){
				log.error("ERROR: processDataSubmit-setLandedCostToItemReceipt - " + _objData.item_receipt, err);

				arrError.push(`${_objData.tranid}: ${err.message || err.toString()}`);
			}
		});

		return arrError;
	}

	/**
	 * Mapping với SS02 theo: Item Receipt, IR Line Key, Item, Cost Category, Action
	 * Mapping được => update Amount, không mapping được => tạo mới
	 */
	const setLCApplication = ({subsidiary, item_receipt, action, rows = []}) =>{
		if(!item_receipt || rows.length == 0) return;

		let arrExists = searchLC0202.getDataSource({item_receipt: item_receipt});

		rows.forEach(_objRow => {
			let objExists = arrExists.find(_objExists => _objExists._1_item_receipt_id == item_receipt
				&& _objExists._2_line * 1 == _objRow.line * 1
				&& _objExists._3_item == _objRow.item
				&& _objExists._4_cost_cate == _objRow.cost_cate
				&& _objExists._5_action == action
			);

			if(!!objExists){
				record.submitFields({
					type: constLCApplication.TYPE,
					id: objExists._6_id,
					values: {
						custrecord_scv_lca_amt: _objRow.amt
					},
					options: {
						enableSourcing: false, ignoreMandatoryFields: true
					}
				});
				return;
			}

			constLCApplication.createRecord({
				custrecord_scv_lca_item_receipt: item_receipt,
				custrecord_scv_lca_ir_line_key: _objRow.line,
				custrecord_scv_lca_item: _objRow.item,
				custrecord_scv_lca_subsidiary: subsidiary,
				custrecord_scv_lca_cost_category: _objRow.cost_cate,
				custrecord_scv_lca_amt: _objRow.amt,
				custrecord_scv_lcs_action: action,
				custrecord_scv_lca_loc: _objRow.loc,
				custrecord_scv_lca_cont_no: _objRow.cont_no,
			});
		});
	}

	const getDataLCApplicationActual = (_itemReceiptId, _arrCostCate = []) =>{
		let itemReceiptId = _itemReceiptId * 1;
		let arrCostCate = _arrCostCate.map(_costCate => _costCate * 1).filter(_costCate => !!_costCate);
		if(!itemReceiptId || arrCostCate.length == 0) return [];

		return query.runSuiteQL({
			query: `SELECT custrecord_scv_lca_ir_line_key AS line,
					custrecord_scv_lca_item AS item,
					custrecord_scv_lca_cost_category AS cost_cate,
					SUM(custrecord_scv_lca_amt) AS amt
				FROM customrecord_scv_lc_application
				WHERE isinactive = 'F'
					AND custrecord_scv_lca_item_receipt = ${itemReceiptId}
					AND custrecord_scv_lcs_action = ${constLCAction.Records.Actual.ID}
					AND custrecord_scv_lca_cost_category IN (${arrCostCate.join(",")})
				GROUP BY custrecord_scv_lca_ir_line_key, custrecord_scv_lca_item, custrecord_scv_lca_cost_category`
		}).asMappedResults();
	}

	/**
	 * Tổng hợp từ Landed Cost Application (action = actual) cập nhật vào line của Item Receipt
	 * Key: {line}, {item}; Cost Category đã tồn tại => update, chưa tồn tại => add line mới
	 * Line.Landed Cost.Amount = {custrecord_scv_lca_amt}/{exchangerate}
	 */
	const setLandedCostToItemReceipt = (_itemReceiptId, _arrCostCate) =>{
		let arrLCApp = getDataLCApplicationActual(_itemReceiptId, _arrCostCate);
		if(arrLCApp.length == 0) return;

		let curRec = record.load({type: "itemreceipt", id: _itemReceiptId, isDynamic: true});

		let exchangerate = curRec.getValue("exchangerate") * 1 || 1;

		if(!curRec.getValue("landedcostperline")){
			curRec.setValue("landedcostperline", true);
		}

		let isChanged = false;

		let sizeSublist = curRec.getLineCount(SUBLIST_ITEM);
		for(let i = 0; i < sizeSublist; i++){
			let line = curRec.getSublistValue(SUBLIST_ITEM, "line", i);
			let item = curRec.getSublistValue(SUBLIST_ITEM, "item", i);

			let arrLCAppOfLine = arrLCApp.filter(_objLCApp => _objLCApp.line * 1 == line * 1 && _objLCApp.item == item);
			if(arrLCAppOfLine.length == 0) continue;

			curRec.selectLine({sublistId: SUBLIST_ITEM, line: i});

			let subRec = curRec.getCurrentSublistSubrecord({sublistId: SUBLIST_ITEM, fieldId: "landedcost"});

			arrLCAppOfLine.forEach(_objLCApp => {
				let amount = constFormat.roundNumber((_objLCApp.amt * 1 || 0) / exchangerate, ROUND_PRECISION);

				let idxLandedCost = -1;
				let sizeLandedCost = subRec.getLineCount(SUBLIST_LANDED_COST);
				for(let j = 0; j < sizeLandedCost; j++){
					if(subRec.getSublistValue(SUBLIST_LANDED_COST, "costcategory", j) == _objLCApp.cost_cate){
						idxLandedCost = j;
						break;
					}
				}

				if(idxLandedCost > -1){
					subRec.selectLine({sublistId: SUBLIST_LANDED_COST, line: idxLandedCost});
				}
				else{
					subRec.selectNewLine({sublistId: SUBLIST_LANDED_COST});
					subRec.setCurrentSublistValue({sublistId: SUBLIST_LANDED_COST, fieldId: "costcategory", value: _objLCApp.cost_cate});
				}

				subRec.setCurrentSublistValue({sublistId: SUBLIST_LANDED_COST, fieldId: "amount", value: amount});
				subRec.commitLine({sublistId: SUBLIST_LANDED_COST});
			});

			curRec.commitLine({sublistId: SUBLIST_ITEM});

			isChanged = true;
		}

		if(isChanged){
			curRec.save({enableSourcing: false, ignoreMandatoryFields: true});
		}
	}

    return {
		getDataCostCategory,
		getDataAllocation,
		getDataItemReceiptLine,
		setRateOfItemReceiptLine,
		setMissingRateOfItemReceiptLine,
		getMethodKey,
		calcAllocation,
		createFileSubmit,
		getDataFileSubmit,
		getDataLCDocSelected,
		getActionByClosePeriod,
		getDataSubmit,
		processDataSubmit,
		setLCApplication,
		setLandedCostToItemReceipt,
    };
});
