/**
 * Nội dung: LC01 - Estimated Landed Cost
 * Key:
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init, create file. FDD LC01 - Estimated Landed Cost, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmja4k)
 *  03 Dec 2026			Huy Pham				Update request No02, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmja4k?comment=1300230000116676)
 *  08 Dec 2026			Huy Pham				FDD LC01 v2 - Estimated Landed Cost chạy schedule theo Container No, Calculation Type apply, Components, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 *  08 Dec 2026			Huy Pham				Item Receipt (create) => Queue Job chạy Scheduled Script LC01 cho Container của IR
 */
define(['N/query', 'N/record', 'N/cache', 'N/runtime', 'N/ui/message', 'N/file',
	'../cons/scv_cons_datastore.js',
	'../cons/scv_cons_queue_job.js',
	'../cons/scv_cons_queue_job_status.js',
	'../cons/scv_cons_search.js',
	'../cons/scv_cons_record.js',
	'../cons/scv_cons_format.js',
	'../cons/scv_cons_search_lc01_01.js',
	'../cons/scv_cons_search_lc01_02.js',
	'../cons/scv_cons_search_lc01_04.js',
	'../cons/scv_cons_search_lc01_05.js',
	'../cons/scv_cons_search_lc01_06.js',
	'../cons/scv_cons_lc_application.js',
	'../cons/scv_cons_lc_action.js',
	'../cons/scv_cons_by_amt_unitprice.js',
	'../cons/scv_cons_landed_cost_allo_method.js',
],
(query, record, cache, runtime, message, file,
	constDataStore,
	constQueueJob,
	constQueueJobStatus,
	constSearch,
	constRecord,
	constFormat,
	searchLC0101,
	searchLC0102,
	searchLC0104,
	searchLC0105,
	searchLC0106,
	constLCApplication,
	constLCAction,
	constByAmtUnitPrice,
	constLCAlloMethod
) => {
	const SUBLIST_ITEM = "item";
	const SUBLIST_LANDED_COST = "landedcostdata";
	const ROUND_PRECISION = 2;
	const MAX_VALUES_FILTER = 1000;

	const FUNCTION_ID = "LC01";
	const CACHE_TTL = 24 * 60 * 60;//seconds, 1 ngày

	//Scheduled Script chạy Est LC cho Container của IR vừa tạo (qua Queue Job)
	const JobScriptCreateIR = {
		TYPE: "SCHEDULED_SCRIPT",
		ID: "customscript_scv_ss_lc01",
		DEPLOYID: "customdeploy_scv_ss_lc01",
		PARAMSID: "custscript_scv_ss_lc01_params"
	}

	/**
	 * Item Receipt (create, afterSubmit): tạo Queue Job chạy Scheduled Script LC01 cho Container của IR (logic schedule theo Container No)
	 * IR không tạo từ PO hoặc không có Container No => bỏ qua
	 */
	const createQueueJobEstLandedCost = (_newRec) =>{
		//IR được save bởi Scheduled Script/Map Reduce LC01 (cập nhật Landed Cost) => không tạo lại Queue Job, tránh lặp vô hạn khi có trigger edit
		if([runtime.ContextType.SCHEDULED, runtime.ContextType.MAP_REDUCE].includes(runtime.executionContext)) return;

		try{
			let contNo = _newRec.getValue("custbody_scv_cont_no");
			if(!contNo || !isCreatedFromPurchaseOrder(_newRec)) return;

			let queueId = constQueueJob.createQueueJob(JobScriptCreateIR.TYPE, JobScriptCreateIR.ID, JobScriptCreateIR.DEPLOYID, JobScriptCreateIR.PARAMSID, JSON.stringify({
				item_receipt: _newRec.id,
				custpage_subsidiary: _newRec.getValue("subsidiary"),
				custpage_cont_no: contNo,
			}));
			if(!queueId){
				throw new Error("Can not create Queue Job.");
			}

			constQueueJob.processQueueJob(JobScriptCreateIR.ID, JobScriptCreateIR.DEPLOYID);

			//beforeLoad đọc trạng thái Queue Job theo queueId (showMessage)
			setCacheMessage(_newRec, {queueId: queueId});
		}catch(err){
			log.error("ERROR: createQueueJobEstLandedCost - " + _newRec.id, err);

			setCacheMessage(_newRec, {
				type: message.Type.ERROR,
				message: "Estimated Landed Cost: " + (err.message || err.toString())
			});
		}
	}

	/**
	 * Item Receipt (create): add Estimated Landed Cost vào từng line & sinh LC Application (Action = Estimate)
	 * Chạy ở afterSubmit để lấy được giá trị của các script tính toán khác (vd: total cbm)
	 * FDD v2: đã chuyển sang chạy schedule theo Container No (scv_mr_lc01.js), giữ lại phòng TH cần chạy tại thời điểm tạo IR
	 */
	const setEstimatedLandedCost = (_newRec) =>{
		try{
			if(!isCreatedFromPurchaseOrder(_newRec)) return;

			let curRec = record.load({type: _newRec.type, id: _newRec.id, isDynamic: true});

			let arrLine = getDataLineOfItemReceipt(curRec);
			if(arrLine.length == 0) return;

			let arrTemplate = getDataEstLCTemplate({
				subsidiary: curRec.getValue("subsidiary"),
				entity: curRec.getValue("custbody_scv_forwarder"),
				trandate: curRec.getValue("trandate"),
				currency: curRec.getValue("currency"),
				location: curRec.getSublistValue(SUBLIST_ITEM, "location", 0),
			});
			if(arrTemplate.length == 0) return;

			calcLandedCostOfLines(arrLine, arrTemplate);

			arrLine = arrLine.filter(_objLine => _objLine.landedCosts.length > 0);
			if(arrLine.length == 0) return;

			setLandedCostToItemReceipt(curRec, arrLine, arrTemplate[0]._1_id);

			curRec.save({enableSourcing: false, ignoreMandatoryFields: true});

			createLCApplication(curRec, arrLine);

			setCacheMessage(_newRec, {
				type: message.Type.CONFIRMATION,
				message: "Estimated Landed Cost: Success."
			});
		}catch(err){
			log.error("ERROR: setEstimatedLandedCost - " + _newRec.id, err);

			setCacheMessage(_newRec, {
				type: message.Type.ERROR,
				message: "Estimated Landed Cost: " + (err.message || err.toString())
			});
		}
	}

	/**
	 * Key cache theo chức năng & record. Ex: LC01_ITEMRECEIPT_123
	 */
	const getCacheKey = (_curRec) =>{
		return [FUNCTION_ID, _curRec.type, _curRec.id].join("_").toUpperCase();
	}

	const getCacheMessage = () =>{
		return cache.getCache({name: FUNCTION_ID, scope: cache.Scope.PRIVATE});
	}

	const setCacheMessage = (_curRec, _options) =>{
		try{
			getCacheMessage().put({key: getCacheKey(_curRec), value: JSON.stringify(_options), ttl: CACHE_TTL});
		}catch(err){
			log.error("ERROR: setCacheMessage - " + _curRec.id, err);
		}
	}

	/**
	 * Lỗi rút gọn từ Note của Queue Job (các dòng "Error: ..."/"Stop: ..." do Scheduled Script ghi)
	 */
	const getErrorShortOfNote = (_note) =>{
		const MAX_LINES = 3, MAX_LENGTH = 200;

		let arrLine = (_note || "").toString().split("\n").filter(_line => /^(Error|Stop):/.test(_line.trim()));

		let arrResult = arrLine.slice(0, MAX_LINES).map(_line => _line.length > MAX_LENGTH ? _line.substring(0, MAX_LENGTH) + "..." : _line);
		if(arrLine.length > MAX_LINES){
			arrResult.push(`(+${arrLine.length - MAX_LINES} more)`);
		}

		return arrResult;
	}

	/**
	 * Trạng thái Queue Job Est LC của IR: Pending/Processing/Completed/Cancel, Completed có lỗi => show lỗi rút gọn
	 * @returns {type, message, isFinal} : isFinal = job đã kết thúc (Completed/Cancel/không tìm thấy) => xóa cache
	 */
	const getMessageOfQueueJob = (_queueId) =>{
		const Status = constQueueJobStatus.RECORDS;

		let objJob = constSearch.getDataLookupFields("customrecord_scv_queue_job", _queueId, ["custrecord_scv_queue_job_status", "custrecord_scv_queue_job_note"]);

		let statusId = objJob.custrecord_scv_queue_job_status?.[0]?.value;
		let statusName = objJob.custrecord_scv_queue_job_status?.[0]?.text || "";
		let prefix = `Estimated Landed Cost: ${statusName} (Queue Job id: ${_queueId})`;

		if(!statusId){
			return {type: message.Type.WARNING, message: `Estimated Landed Cost: Queue Job id ${_queueId} not found.`, isFinal: true};
		}

		if(statusId == Status.PENDING.ID || statusId == Status.PROCESSING.ID){
			return {type: message.Type.INFORMATION, message: prefix, isFinal: false};
		}

		if(statusId == Status.CANCEL.ID){
			return {type: message.Type.WARNING, message: prefix, isFinal: true};
		}

		let arrError = getErrorShortOfNote(objJob.custrecord_scv_queue_job_note);
		if(arrError.length > 0){
			let type = arrError.some(_line => _line.indexOf("Error:") == 0) ? message.Type.ERROR : message.Type.WARNING;

			return {type: type, message: prefix + "<br>" + arrError.join("<br>"), isFinal: true};
		}

		return {type: message.Type.CONFIRMATION, message: prefix, isFinal: true};
	}

	/**
	 * beforeLoad (context: USER_INTERFACE): show kết quả chạy Estimated Landed Cost
	 * Cache có queueId => show trạng thái Queue Job, job Pending/Processing giữ cache để lần mở sau xem tiếp, job kết thúc show 1 lần rồi xóa cache
	 * Cache có message (lỗi khi tạo Queue Job, logic cũ) => show 1 lần rồi xóa cache
	 */
	const showMessage = (scriptContext) =>{
		if(runtime.executionContext != runtime.ContextType.USER_INTERFACE) return;

		let newRec = scriptContext.newRecord;
		if(!newRec.id) return;

		let myCache = getCacheMessage();
		let cacheKey = getCacheKey(newRec);

		let valueCache = myCache.get({key: cacheKey});
		if(!valueCache) return;

		let options = JSON.parse(valueCache);

		if(!!options.queueId){
			try{
				Object.assign(options, getMessageOfQueueJob(options.queueId));
			}
			catch(err){
				log.error("ERROR: showMessage-getMessageOfQueueJob - " + newRec.id, err);
				return;
			}
		}

		if(options.isFinal !== false){
			myCache.remove({key: cacheKey});
		}

		scriptContext.form.addPageInitMessage({
			type: options.type,
			message: options.message,
			duration: -1
		});
	}

	const isCreatedFromPurchaseOrder = (_curRec) =>{
		let createdfrom = _curRec.getValue("createdfrom");
		if(!createdfrom) return false;

		let objCreatedFrom = constSearch.getDataLookupFields("transaction", createdfrom, ["recordtype"]);

		return objCreatedFrom.recordtype == "purchaseorder";
	}

	/**
	 * Chỉ lấy các line có {item.tracklandedcost} = T
	 */
	const getDataLineOfItemReceipt = (_curRec) =>{
		let arrResult = [];

		let sizeSublist = _curRec.getLineCount(SUBLIST_ITEM);
		for(let i = 0; i < sizeSublist; i++){
			let objLine = {index: i, landedCosts: []};
			objLine.line = _curRec.getSublistValue(SUBLIST_ITEM, "line", i);
			objLine.item = _curRec.getSublistValue(SUBLIST_ITEM, "item", i);
			objLine.location = _curRec.getSublistValue(SUBLIST_ITEM, "location", i);
			objLine.quantity = _curRec.getSublistValue(SUBLIST_ITEM, "quantity", i) * 1 || 0;
			objLine.total_cbm = _curRec.getSublistValue(SUBLIST_ITEM, "custcol_scv_total_cbm", i) * 1 || 0;
			objLine.amount = _curRec.getSublistValue(SUBLIST_ITEM, "amount", i) * 1
				|| constFormat.roundNumber(objLine.quantity * (_curRec.getSublistValue(SUBLIST_ITEM, "rate", i) * 1 || 0), ROUND_PRECISION);

			arrResult.push(objLine);
		}

		let arrItemTrack = getDataItemTrackLandedCost(arrResult.map(_objLine => _objLine.item));

		return arrResult.filter(_objLine => arrItemTrack.includes(_objLine.item.toString()));
	}

	const getDataItemTrackLandedCost = (_arrItem = []) =>{
		let arrItem = [...new Set(_arrItem.filter(_item => !!_item))];
		if(arrItem.length == 0) return [];

		let resultSQL = query.runSuiteQL({
			query: `SELECT id
				FROM item
				WHERE tracklandedcost = 'T' AND id IN (${arrItem.join(",")})`
		}).asMappedResults();

		return resultSQL.map(_objRes => _objRes.id.toString());
	}

	/**
	 * SS02: vendor template so sánh với Shipping Vendor (custbody_scv_forwarder) của Item Receipt
	 * Match nhiều dòng cùng cost category thì lấy dòng đầu tiên
	 * @param {Object} _params
	 * @param {String} _params.subsidiary
	 * @param {String} _params.entity : Shipping Vendor
	 * @param {Date|String} _params.trandate
	 * @param {String} _params.currency
	 * @param {String} _params.location
	 */
	const getDataEstLCTemplate = (_params) =>{
		let arrDataSource = searchLC0101.getDataSource(_params);

		let arrResult = [];
		arrDataSource.forEach(_objRes => {
			if(!_objRes._2_cost_cate) return;

			let isExists = arrResult.some(_objExists => _objExists._2_cost_cate == _objRes._2_cost_cate);
			if(!isExists){
				arrResult.push(_objRes);
			}
		});

		return arrResult;
	}

	const getFieldWeightByMethod = (_method) =>{
		const Method = constLCAlloMethod.Records;

		switch(_method * 1){
			case Method.M3.ID: return "total_cbm";
			case Method.Value.ID: return "amount";
			case Method.Quantity.ID: return "quantity";
		}

		return "";
	}

	/**
	 * SS02 Cột <12.component>: Cost Category (multiple select)
	 * @returns {Array} id Cost Category (string)
	 */
	const getComponentsOfTemplate = (_objTemplate) =>{
		return (_objTemplate._12_component || "").toString().split(",").filter(_costCate => !!_costCate);
	}

	/**
	 * Thứ tự tính: (1) các dòng không có Components tính trước; (2) dòng có Components chỉ tính khi tất cả component của nó đã tính xong
	 * Component không có trong template (không được tính) => xem như đã tính xong (= 0)
	 * Không phụ thuộc thứ tự nhập trên Template Detail
	 */
	const getTemplateByCalcOrder = (_arrTemplate) =>{
		let arrResult = [];

		let setCostCateOfTemplate = new Set(_arrTemplate.map(_objTemplate => _objTemplate._2_cost_cate.toString()));
		let setCostCateDone = new Set();

		let arrPending = [..._arrTemplate];
		while(arrPending.length > 0){
			let arrReady = arrPending.filter(_objTemplate => getComponentsOfTemplate(_objTemplate).every(_costCate =>
				setCostCateDone.has(_costCate) || !setCostCateOfTemplate.has(_costCate)
			));

			//Components lặp vòng (vd: A có component B, B có component A) => không tính được
			if(arrReady.length == 0){
				log.error("ERROR: getTemplateByCalcOrder - Components lặp vòng", arrPending.map(_objTemplate => _objTemplate._11_id_detail));
				break;
			}

			arrReady.forEach(_objTemplate => {
				arrResult.push(_objTemplate);
				setCostCateDone.add(_objTemplate._2_cost_cate.toString());
			});

			arrPending = arrPending.filter(_objTemplate => !arrReady.includes(_objTemplate));
		}

		return arrResult;
	}

	/**
	 * Phân bổ theo trọng số (m3|value|quantity) của line, chênh lệch làm tròn dồn vào line cuối cùng có trọng số
	 * @param {Function} _getTotalOfLine : (_objLine) => tổng cần phân bổ, theo currency của line
	 * @returns [{objLine, amount}]
	 */
	const allocateByWeight = (_arrLine, _fieldWeight, _getTotalOfLine) =>{
		if(!_fieldWeight) return [];

		let arrLine = _arrLine.filter(_objLine => !!_objLine[_fieldWeight]);

		let totalWeight = arrLine.reduce((_total, _objLine) => _total + _objLine[_fieldWeight], 0);
		if(!totalWeight) return [];

		let totalExpected = 0, totalActual = 0;

		let arrLandedCost = arrLine.map(_objLine => {
			let amountRaw = _getTotalOfLine(_objLine) * _objLine[_fieldWeight] / totalWeight;
			totalExpected += amountRaw;

			let amount = constFormat.roundNumber(amountRaw, ROUND_PRECISION);
			totalActual = constFormat.roundNumber(totalActual + amount, ROUND_PRECISION);

			return {objLine: _objLine, amount: amount};
		});

		//Dồn chênh lệch làm tròn vào line cuối
		constRecord.recalcSyncBalanaceAllocation(arrLandedCost, constFormat.roundNumber(totalExpected, ROUND_PRECISION), totalActual, "amount", ROUND_PRECISION);

		return arrLandedCost;
	}

	/**
	 * apply + importduty|sst: = (Line IR (M) + Σ LC(line, Component)) * Rate
	 * Rate ID, Rate SST đã chia 100 tại setRateOfLines
	 */
	const calcLandedCostByComponent = (_arrLine, _objTemplate) =>{
		const Method = constLCAlloMethod.Records;

		let fieldRate = _objTemplate._4_method == Method.ImportDuty.ID ? "importduty" : "sst";
		let arrComponent = getComponentsOfTemplate(_objTemplate);

		return _arrLine.map(_objLine => {
			let totalComponent = _objLine.landedCosts
				.filter(_objLandedCost => arrComponent.includes(_objLandedCost.cost_cate.toString()))
				.reduce((_total, _objLandedCost) => _total + _objLandedCost.amount, 0);

			let amount = constFormat.roundNumber((_objLine.amount + totalComponent) * (_objLine[fieldRate] || 0), ROUND_PRECISION);

			return {objLine: _objLine, amount: amount};
		});
	}

	/**
	 * amount + m3|value|quantity: = amt * Line IR / SUM(IR)
	 * unitprice + m3|quantity: = unit/price * Line IR
	 * apply + m3|value: = Rec (C) * Line IR / SUM(IR), Rec (C) quy đổi về currency của IR (chia exchangerate của line)
	 * apply + importduty|sst: = (Line IR (M) + Σ LC(line, Component)) * Rate
	 * @param {Object} _objRecCost : Rec (C) theo Cost Category (base currency)
	 */
	const calcLandedCostOfTemplate = (_arrLine, _objTemplate, _objRecCost = {}) =>{
		const ByAmtUnitPrice = constByAmtUnitPrice.Records;
		const Method = constLCAlloMethod.Records;

		let fieldWeight = getFieldWeightByMethod(_objTemplate._4_method);

		switch(_objTemplate._3_by_amt_unitprice * 1){
			case ByAmtUnitPrice.Amount.ID:{
				let amt = _objTemplate._6_amt * 1 || 0;

				return allocateByWeight(_arrLine, fieldWeight, () => amt);
			}
			case ByAmtUnitPrice.UnitPrice.ID:{
				if(!fieldWeight || _objTemplate._4_method == Method.Value.ID) return [];

				let unit_price = _objTemplate._5_unit_price * 1 || 0;

				return _arrLine.map(_objLine => ({
					objLine: _objLine,
					amount: constFormat.roundNumber(unit_price * _objLine[fieldWeight], ROUND_PRECISION)
				}));
			}
			case ByAmtUnitPrice.Apply.ID:{
				if([Method.ImportDuty.ID, Method.SST.ID].includes(_objTemplate._4_method * 1)){
					return calcLandedCostByComponent(_arrLine, _objTemplate);
				}

				//Rec (C) = 0 hoặc không có kết quả SS03: không tạo estimate cho Cost Category đó
				let recCost = _objRecCost[_objTemplate._2_cost_cate] * 1 || 0;
				if(!recCost) return [];

				return allocateByWeight(_arrLine, fieldWeight, _objLine => recCost / (_objLine.exchangerate || 1));
			}
		}

		return [];
	}

	/**
	 * Kết quả ghi vào _objLine.landedCosts: [{cost_cate, amount, id_detail}], amount theo currency của IR
	 * @param {Object} _objRecCost : Rec (C) theo Cost Category (base currency), dùng cho Calculation Type = apply
	 */
	const calcLandedCostOfLines = (_arrLine, _arrTemplate, _objRecCost = {}) =>{
		getTemplateByCalcOrder(_arrTemplate).forEach(_objTemplate => {
			let arrLandedCost = calcLandedCostOfTemplate(_arrLine, _objTemplate, _objRecCost);

			arrLandedCost.forEach(_objLandedCost => {
				if(!_objLandedCost.amount) return;

				_objLandedCost.objLine.landedCosts.push({
					cost_cate: _objTemplate._2_cost_cate,
					amount: _objLandedCost.amount,
					id_detail: _objTemplate._11_id_detail,
				});
			});
		});

		return _arrLine;
	}

	/**
	 * @param {Record} _curRec : Item Receipt, dynamic mode
	 */
	const setLandedCostToItemReceipt = (_curRec, _arrLine, _templateId) =>{
		if(!_curRec.getValue("landedcostperline")){
			_curRec.setValue("landedcostperline", true);
		}

		_arrLine.forEach(_objLine => {
			_curRec.selectLine({sublistId: SUBLIST_ITEM, line: _objLine.index});

			let subRec = _curRec.getCurrentSublistSubrecord({sublistId: SUBLIST_ITEM, fieldId: "landedcost"});

			//1 line Item Receipt không được trùng Cost Category
			let arrCostCateExists = [];
			let sizeLandedCost = subRec.getLineCount(SUBLIST_LANDED_COST);
			for(let i = 0; i < sizeLandedCost; i++){
				arrCostCateExists.push(subRec.getSublistValue(SUBLIST_LANDED_COST, "costcategory", i).toString());
			}

			_objLine.landedCosts = _objLine.landedCosts.filter(_objLandedCost => !arrCostCateExists.includes(_objLandedCost.cost_cate.toString()));

			_objLine.landedCosts.forEach(_objLandedCost => {
				subRec.selectNewLine({sublistId: SUBLIST_LANDED_COST});
				subRec.setCurrentSublistValue({sublistId: SUBLIST_LANDED_COST, fieldId: "costcategory", value: _objLandedCost.cost_cate});
				subRec.setCurrentSublistValue({sublistId: SUBLIST_LANDED_COST, fieldId: "amount", value: _objLandedCost.amount});
				subRec.commitLine({sublistId: SUBLIST_LANDED_COST});
			});

			_curRec.setCurrentSublistValue({sublistId: SUBLIST_ITEM, fieldId: "custcol_scv_lc_template", value: _templateId});

			_curRec.commitLine({sublistId: SUBLIST_ITEM});
		});
	}

	const createLCApplication = (_curRec, _arrLine) =>{
		let subsidiary = _curRec.getValue("subsidiary");
		let exchangerate = _curRec.getValue("exchangerate") * 1;
		let contNo = _curRec.getValue("custbody_scv_cont_no");

		_arrLine.forEach(_objLine => {
			_objLine.landedCosts.forEach(_objLandedCost => {
				constLCApplication.createRecord({
					custrecord_scv_lca_item_receipt: _curRec.id,
					custrecord_scv_lca_ir_line_key: _objLine.line,
					custrecord_scv_lca_item: _objLine.item,
					custrecord_scv_lca_subsidiary: subsidiary,
					custrecord_scv_lca_loc: _objLine.location,
					custrecord_scv_lca_cost_category: _objLandedCost.cost_cate,
					custrecord_scv_lca_cont_no: contNo,
					custrecord_scv_lca_amt: _objLandedCost.amount * exchangerate,
					custrecord_scv_lcs_action: constLCAction.Records.Estimate.ID,
					custrecord_scv_lca_est_temp_detail: _objLandedCost.id_detail,
				});
			});
		});
	}

	/* ======================================== Schedule (FDD v2) ======================================== */

	/**
	 * Data Submit của Suitelet LC01 => lưu file JSON, Queue Job/Map Reduce chỉ truyền id của file
	 * @param {Object} _dataSubmit : {custpage_subsidiary, custpage_cont_no}
	 * @returns id của file
	 */
	const createFileSubmit = (_dataSubmit) =>{
		let key = FUNCTION_ID + "_" + Date.now();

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

	/**
	 * SS00, filter Container No tối đa MAX_VALUES_FILTER giá trị/lần search
	 * @param {Object} _params : custpage_subsidiary, custpage_cont_no, custpage_fromdate, custpage_todate (scv_cons_search_lc01_06.js)
	 */
	const getDataItemReceiptTrigger = (_params = {}) =>{
		let arrContNo = (_params.custpage_cont_no || "").toString().split(",").filter(_contNo => !!_contNo);
		if(arrContNo.length == 0){
			return searchLC0106.getDataSource({..._params, custpage_cont_no: ""});
		}

		let arrResult = [];
		while(arrContNo.length > 0){
			arrResult = arrResult.concat(searchLC0106.getDataSource({..._params, custpage_cont_no: arrContNo.splice(0, MAX_VALUES_FILTER)}));
		}

		return arrResult;
	}

	/**
	 * B1 - SS00: Item Receipt (header) tạo trong ngày hoặc chưa chạy xong Est LC, group theo Container No
	 * Container có nhiều IR tại SS00 thì lấy IR tạo sớm nhất (SS00 sort Date Created ASC) để match template
	 * @param {Object} _params : không truyền (deploy schedule) => toàn bộ SS00; Suitelet LC01 truyền custpage_subsidiary, custpage_cont_no
	 * @returns [{cont_no, item_receipts: [id], trigger: {subsidiary, shipping_vendor, date, currency, location}}]
	 */
	const getDataContainerToRun = (_params = {}) =>{
		let objContainer = {};

		getDataItemReceiptTrigger(_params).forEach(_objRes => {
			let contNo = _objRes._2_cont_no;
			if(!contNo) return;

			if(!objContainer[contNo]){
				objContainer[contNo] = {
					cont_no: contNo,
					item_receipts: [],
					trigger: {
						subsidiary: _objRes._6_subsidiary,
						shipping_vendor: _objRes._8_shipping_vendor,
						date: _objRes._5_date,
						currency: _objRes._9_currency,
						location: _objRes._10_location,
					},
				};
			}

			if(!objContainer[contNo].item_receipts.includes(_objRes._1_id)){
				objContainer[contNo].item_receipts.push(_objRes._1_id);
			}
		});

		return Object.values(objContainer);
	}

	/**
	 * B2 - SS01: toàn bộ line IR của Container (kể cả IR đã chạy xong)
	 * Sort theo IR, line để dòng IR cuối cùng của container (nhận chênh lệch làm tròn) cố định giữa các lần chạy
	 */
	const getDataLineOfContainer = (_contNo) =>{
		let arrLine = searchLC0102.getDataSource({cont_no: _contNo}).map(_objRes => ({
			item_receipt: _objRes._1_id,
			trandate: _objRes._3_date,
			subsidiary: _objRes._4_subsidiary,
			line: _objRes._9_line_key,
			item: _objRes._10_item,
			quantity: _objRes._11_quantity * 1 || 0,
			total_cbm: _objRes._12_total_cbm * 1 || 0,
			amount: _objRes._13_amount_fc * 1 || 0,
			location: _objRes._15_location,
			exchangerate: _objRes._16_exchangerate * 1 || 1,
			landedCosts: [],
		}));

		arrLine.sort((a, b) => (a.item_receipt * 1 - b.item_receipt * 1) || (a.line * 1 - b.line * 1));

		return arrLine;
	}

	const getLastDateOfLines = (_arrLine) =>{
		let lastDate = null;

		_arrLine.forEach(_objLine => {
			let trandate = constFormat.parseDate(_objLine.trandate);
			if(!!trandate && (!lastDate || trandate > lastDate)){
				lastDate = trandate;
			}
		});

		return lastDate;
	}

	/**
	 * Landed Cost Category (customrecord_scv_lc_cate) -> Cost Category (native) ({custrecord_scv_lcc_cost_cate})
	 * @returns {Object} key là id của Landed Cost Category
	 */
	const getDataCostCateOfLCCate = (_arrLCCate = []) =>{
		let objResult = {};

		let arrLCCate = [...new Set(_arrLCCate.map(_lcCate => _lcCate * 1).filter(_lcCate => !!_lcCate))];

		while(arrLCCate.length > 0){
			let resultSQL = query.runSuiteQL({
				query: `SELECT id, custrecord_scv_lcc_cost_cate AS cost_cate
					FROM customrecord_scv_lc_cate
					WHERE id IN (${arrLCCate.splice(0, MAX_VALUES_FILTER).join(",")})`
			}).asMappedResults();

			resultSQL.forEach(_objRes => {
				objResult[_objRes.id] = _objRes.cost_cate;
			});
		}

		return objResult;
	}

	/**
	 * SS03: Rec (C) theo Cost Category (base currency), chỉ lấy chi phí ghi nhận trước khi nhận hàng (<= ngày IR mới nhất của container)
	 * Chỉ các dòng template apply không có Components mới search SS03
	 * SS03 Cột <2.cost_cate> là Landed Cost Category ({custcol_scv_lc_cate}) => quy về Cost Category (native) như template
	 * @returns {Object} key là Cost Category (native)
	 */
	const getDataRecordedCost = (_contNo, _lastDate, _arrTemplate) =>{
		let arrCostCate = _arrTemplate.filter(_objTemplate => _objTemplate._3_by_amt_unitprice == constByAmtUnitPrice.Records.Apply.ID
			&& getComponentsOfTemplate(_objTemplate).length == 0
		).map(_objTemplate => _objTemplate._2_cost_cate);
		if(arrCostCate.length == 0 || !_lastDate) return {};

		let arrDataSource = searchLC0104.getDataSource({cont_no: _contNo, trandate: _lastDate, cost_cate: arrCostCate});

		let objCostCateOfLCCate = getDataCostCateOfLCCate(arrDataSource.map(_objRes => _objRes._2_cost_cate));

		let objResult = {};

		arrDataSource.forEach(_objRes => {
			let costCate = objCostCateOfLCCate[_objRes._2_cost_cate];
			if(!costCate) return;

			objResult[costCate] = (objResult[costCate] || 0) + (_objRes._3_amt * 1 || 0);
		});

		return objResult;
	}

	/**
	 * Import Duty Rate, SST Rate (%) theo HS Code của item ({custitem_boc_hscode})
	 * @returns {Object} key là id của item: {importduty, sst}
	 */
	const getDataRateOfItem = (_arrItem = []) =>{
		let objResult = {};

		let arrItem = [...new Set(_arrItem.map(_item => _item * 1).filter(_item => !!_item))];

		while(arrItem.length > 0){
			let resultSQL = query.runSuiteQL({
				query: `SELECT item.id, hscode.custrecord_boc_hscode_importduty AS importduty, hscode.custrecord_boc_hscode_sstrate AS sst
					FROM item
					INNER JOIN customrecord_boc_hscode hscode ON hscode.id = item.custitem_boc_hscode
					WHERE item.id IN (${arrItem.splice(0, MAX_VALUES_FILTER).join(",")})`
			}).asMappedResults();

			resultSQL.forEach(_objRes => {
				objResult[_objRes.id] = _objRes;
			});
		}

		return objResult;
	}

	/**
	 * Rate ID = {custrecord_boc_hscode_importduty}/100, Rate SST = {custrecord_boc_hscode_sstrate}/100
	 * Chỉ lấy khi template có dòng method importduty/sst; item không có HS Code/rate => rate = 0
	 */
	const setRateOfLines = (_arrLine, _arrTemplate) =>{
		const Method = constLCAlloMethod.Records;

		let isUseRate = _arrTemplate.some(_objTemplate => [Method.ImportDuty.ID, Method.SST.ID].includes(_objTemplate._4_method * 1));
		if(!isUseRate) return _arrLine;

		let objRateOfItem = getDataRateOfItem(_arrLine.map(_objLine => _objLine.item));

		_arrLine.forEach(_objLine => {
			let objRate = objRateOfItem[_objLine.item] || {};

			_objLine.importduty = (objRate.importduty * 1 || 0) / 100;
			_objLine.sst = (objRate.sst * 1 || 0) / 100;
		});

		return _arrLine;
	}

	const getKeyOfLCApplication = (_itemReceipt, _line, _item, _costCate) =>{
		return [_itemReceipt * 1, _line * 1, _item, _costCate].join("|");
	}

	/**
	 * SS04: Landed Cost Application (estimate/actual) của Container
	 * @returns {Object} key: item receipt|line|item|cost category
	 */
	const getDataLCApplicationOfContainer = (_contNo) =>{
		let objResult = {};

		searchLC0105.getDataSource({cont_no: _contNo}).forEach(_objRes => {
			objResult[getKeyOfLCApplication(_objRes._1_item_receipt, _objRes._2_line_key, _objRes._3_item, _objRes._4_cost_cate)] = _objRes;
		});

		return objResult;
	}

	/**
	 * B2 - B6: tính Estimated Landed Cost cho 1 Container
	 * IR tại SS00 luôn có trong kết quả (kể cả không có line/không tính được) để được đánh dấu Est LC Done
	 * @param {Object} _objCont : phần tử của getDataContainerToRun
	 * @returns [{item_receipt, cont_no, subsidiary, exchangerate, template_id, rows: [{line, item, location, cost_cate, amount, id_detail, est_id}]}]
	 */
	const calcEstLandedCostOfContainer = (_objCont) =>{
		let contNo = _objCont.cont_no;

		//B2
		let arrLine = getDataLineOfContainer(contNo);

		//B3
		let arrTemplate = arrLine.length == 0 ? [] : getDataEstLCTemplate({
			subsidiary: _objCont.trigger.subsidiary,
			entity: _objCont.trigger.shipping_vendor,
			trandate: _objCont.trigger.date,
			currency: _objCont.trigger.currency,
			location: _objCont.trigger.location,
		});

		let objLCApp = {};

		if(arrTemplate.length > 0){
			//B4, B5
			let objRecCost = getDataRecordedCost(contNo, getLastDateOfLines(arrLine), arrTemplate);

			setRateOfLines(arrLine, arrTemplate);

			calcLandedCostOfLines(arrLine, arrTemplate, objRecCost);

			objLCApp = getDataLCApplicationOfContainer(contNo);
		}

		let templateId = arrTemplate[0]?._1_id || "";

		let objItemReceipt = {};
		let getItemReceipt = (_itemReceipt, _objLine = {}) =>{
			if(!objItemReceipt[_itemReceipt]){
				objItemReceipt[_itemReceipt] = {
					item_receipt: _itemReceipt,
					cont_no: contNo,
					subsidiary: _objLine.subsidiary || "",
					exchangerate: _objLine.exchangerate || 1,
					template_id: templateId,
					rows: [],
				};
			}

			return objItemReceipt[_itemReceipt];
		}

		arrLine.forEach(_objLine => {
			let objIR = getItemReceipt(_objLine.item_receipt, _objLine);

			_objLine.landedCosts.forEach(_objLandedCost => {
				let objExists = objLCApp[getKeyOfLCApplication(_objLine.item_receipt, _objLine.line, _objLine.item, _objLandedCost.cost_cate)];

				//B6: Cost Category đã chạy actual => skip, giữ nguyên trên IR
				if((objExists?._9_actual_count * 1 || 0) > 0) return;

				objIR.rows.push({
					line: _objLine.line,
					item: _objLine.item,
					location: _objLine.location,
					cost_cate: _objLandedCost.cost_cate,
					amount: _objLandedCost.amount,
					id_detail: _objLandedCost.id_detail,
					est_id: objExists?._8_est_id || "",
				});
			});
		});

		_objCont.item_receipts.forEach(_itemReceipt => getItemReceipt(_itemReceipt));

		return Object.values(objItemReceipt);
	}

	/**
	 * B7: Landed Cost Application (Action = estimate): SS04 Cột <8.est_id> có giá trị => cập nhật đè, trống => tạo mới
	 * Amount = amount (currency của IR) * exchangerate của IR
	 */
	const setLCApplicationEstimate = (_objIR) =>{
		_objIR.rows.forEach(_objRow => {
			let amt = _objRow.amount * _objIR.exchangerate;

			if(!!_objRow.est_id){
				record.submitFields({
					type: constLCApplication.TYPE,
					id: _objRow.est_id,
					values: {
						custrecord_scv_lca_amt: amt,
						custrecord_scv_lca_est_temp_detail: _objRow.id_detail,
					},
					options: {
						enableSourcing: false, ignoreMandatoryFields: true
					}
				});
				return;
			}

			constLCApplication.createRecord({
				custrecord_scv_lca_item_receipt: _objIR.item_receipt,
				custrecord_scv_lca_ir_line_key: _objRow.line,
				custrecord_scv_lca_item: _objRow.item,
				custrecord_scv_lca_subsidiary: _objIR.subsidiary,
				custrecord_scv_lca_loc: _objRow.location,
				custrecord_scv_lca_cost_category: _objRow.cost_cate,
				custrecord_scv_lca_cont_no: _objIR.cont_no,
				custrecord_scv_lca_amt: amt,
				custrecord_scv_lcs_action: constLCAction.Records.Estimate.ID,
				custrecord_scv_lca_est_temp_detail: _objRow.id_detail,
			});
		});
	}

	/**
	 * B8: cập nhật Landed Cost trên line IR theo {line}, {item}: Cost Category đã có => cập nhật, chưa có => thêm mới
	 * Cost Category bị skip hoặc không có kết quả: giữ nguyên, không xóa
	 * @param {Record} _curRec : Item Receipt, dynamic mode
	 */
	const setLandedCostByRows = (_curRec, _arrRow, _templateId) =>{
		if(_arrRow.length == 0) return;

		if(!_curRec.getValue("landedcostperline")){
			_curRec.setValue("landedcostperline", true);
		}

		let sizeSublist = _curRec.getLineCount(SUBLIST_ITEM);
		for(let i = 0; i < sizeSublist; i++){
			let line = _curRec.getSublistValue(SUBLIST_ITEM, "line", i);
			let item = _curRec.getSublistValue(SUBLIST_ITEM, "item", i);

			let arrRowOfLine = _arrRow.filter(_objRow => _objRow.line * 1 == line * 1 && _objRow.item == item);
			if(arrRowOfLine.length == 0) continue;

			_curRec.selectLine({sublistId: SUBLIST_ITEM, line: i});

			let subRec = _curRec.getCurrentSublistSubrecord({sublistId: SUBLIST_ITEM, fieldId: "landedcost"});

			arrRowOfLine.forEach(_objRow => {
				let idxLandedCost = -1;
				let sizeLandedCost = subRec.getLineCount(SUBLIST_LANDED_COST);
				for(let j = 0; j < sizeLandedCost; j++){
					if(subRec.getSublistValue(SUBLIST_LANDED_COST, "costcategory", j) == _objRow.cost_cate){
						idxLandedCost = j;
						break;
					}
				}

				if(idxLandedCost > -1){
					subRec.selectLine({sublistId: SUBLIST_LANDED_COST, line: idxLandedCost});
				}
				else{
					subRec.selectNewLine({sublistId: SUBLIST_LANDED_COST});
					subRec.setCurrentSublistValue({sublistId: SUBLIST_LANDED_COST, fieldId: "costcategory", value: _objRow.cost_cate});
				}

				subRec.setCurrentSublistValue({sublistId: SUBLIST_LANDED_COST, fieldId: "amount", value: _objRow.amount});
				subRec.commitLine({sublistId: SUBLIST_LANDED_COST});
			});

			if(!!_templateId){
				_curRec.setCurrentSublistValue({sublistId: SUBLIST_ITEM, fieldId: "custcol_scv_lc_template", value: _templateId});
			}

			_curRec.commitLine({sublistId: SUBLIST_ITEM});
		}
	}

	/**
	 * B7 -> B8 cho 1 Item Receipt, lưu IR thành công => Est LC Done = T
	 * @param {Object} _objIR : phần tử của calcEstLandedCostOfContainer
	 */
	const setEstLandedCostOfItemReceipt = (_objIR) =>{
		if(_objIR.rows.length == 0){
			setEstLCDone(_objIR.item_receipt, true);
			return;
		}

		setLCApplicationEstimate(_objIR);

		let curRec = record.load({type: "itemreceipt", id: _objIR.item_receipt, isDynamic: true});

		setLandedCostByRows(curRec, _objIR.rows, _objIR.template_id);

		curRec.setValue("custbody_scv_est_lc_done", true);

		curRec.save({enableSourcing: false, ignoreMandatoryFields: true});
	}

	/**
	 * Est LC Done = F khi lỗi (kể cả IR đã chạy trước đó) để lần chạy sau lấy lại (SS00)
	 */
	const setEstLCDone = (_itemReceiptId, _isDone) =>{
		try{
			record.submitFields({
				type: "itemreceipt",
				id: _itemReceiptId,
				values: {
					custbody_scv_est_lc_done: _isDone
				},
				options: {
					enableSourcing: false, ignoreMandatoryFields: true
				}
			});
		}
		catch(err){
			log.error("ERROR: setEstLCDone - " + _itemReceiptId, err);
		}
	}

    return {
		JobScriptCreateIR,
		createQueueJobEstLandedCost,
		setEstimatedLandedCost,
		showMessage,
		getDataLineOfItemReceipt,
		getDataEstLCTemplate,
		calcLandedCostOfLines,
		setLandedCostToItemReceipt,
		createLCApplication,
		createFileSubmit,
		getDataFileSubmit,
		getDataContainerToRun,
		calcEstLandedCostOfContainer,
		setEstLandedCostOfItemReceipt,
		setEstLCDone,
    };
});
