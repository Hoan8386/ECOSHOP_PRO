/**
 * Nội dung: Estimated Landed Cost Template / Template Detail
 * - Copy Components của Landed Cost Allocation Method sang Component trên Template Detail
 * - LC05 Estimated Landed Cost Template Validation: R1 (trùng Cost Category + Location), R2 (Amount / Unit Price theo Calculation Type),
 *   R3 (From Date <= To Date), R4 (chồng lấn thời gian theo header)
 * Key:
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init, create file. FDD LC01 v2 - Component trên Template Detail, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 *  08 Dec 2026         Huy Pham                FDD LC05 v4 - Estimated Landed Cost Template Validation, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjypb)
 *  23 Dec 2026         Hoan Nguyen             Make Copy Estimated Landed Cost Template, from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmkbnz)
 *  24 Dec 2026         Hoan Nguyen             Make Copy: copy thêm Template Name, from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmkbnz?comment=1300230000142626)
 */
define(['N/search', 'N/format', 'N/error', 'N/record', 'N/url',
	'../cons/scv_cons_landed_cost_allo_method.js',
	'../cons/scv_cons_by_amt_unitprice.js',
	'../cons/scv_cons_lc_tmpl.js',
	'../cons/scv_cons_lc_tmpl_d.js',
],
(search, format, error, record, url,
	constLCAlloMethod,
	constByAmtUnitPrice,
	constLCTmpl,
	constLCTmplD
) => {
	const SUBLIST_DETAIL = "recmachcustrecord_scv_elct_temp_d";

	/**
	 * Components ({custrecord_scv_lcam_component}) của Landed Cost Allocation Method
	 * @returns {Array} id Cost Category
	 */
	const getComponentsOfMethod = (_method) =>{
		if(!_method) return [];

		let objRes = search.lookupFields({type: constLCAlloMethod.TYPE, id: _method, columns: ["custrecord_scv_lcam_component"]});

		return (objRes.custrecord_scv_lcam_component || []).map(_objComponent => _objComponent.value);
	}

	/**
	 * Client fieldChanged: chọn/đổi Landed Cost Allocation Method trên sublist Detail của Template
	 */
	const setComponentByMethodChanged = (scriptContext) =>{
		if(scriptContext.sublistId != SUBLIST_DETAIL || scriptContext.fieldId != "custrecord_scv_elct_allo_method_d") return;

		let curRec = scriptContext.currentRecord;

		let method = curRec.getCurrentSublistValue({sublistId: SUBLIST_DETAIL, fieldId: "custrecord_scv_elct_allo_method_d"});

		curRec.setCurrentSublistValue({sublistId: SUBLIST_DETAIL, fieldId: "custrecord_scv_elct_component_d", value: getComponentsOfMethod(method)});
	}

	/**
	 * beforeSubmit Template: sublist Detail, copy Components cho line mới hoặc line đổi method (so với line cùng id của oldRecord)
	 * Giá trị lưu cố định trên detail: method không đổi thì không copy lại (master data method đổi cũng không ảnh hưởng)
	 */
	const setComponentBeforeSubmit = (scriptContext) =>{
		if(!["create", "edit"].includes(scriptContext.type)) return;

		let newRec = scriptContext.newRecord;
		let oldRec = scriptContext.oldRecord;

		let objMethodOld = {};
		if(!!oldRec){
			let sizeOld = oldRec.getLineCount(SUBLIST_DETAIL);
			for(let i = 0; i < sizeOld; i++){
				objMethodOld[oldRec.getSublistValue(SUBLIST_DETAIL, "id", i)] = oldRec.getSublistValue(SUBLIST_DETAIL, "custrecord_scv_elct_allo_method_d", i);
			}
		}

		let objComponentOfMethod = {};

		let sizeSublist = newRec.getLineCount(SUBLIST_DETAIL);
		for(let i = 0; i < sizeSublist; i++){
			let id = newRec.getSublistValue(SUBLIST_DETAIL, "id", i);
			let method = newRec.getSublistValue(SUBLIST_DETAIL, "custrecord_scv_elct_allo_method_d", i);

			if(!!id && (id in objMethodOld) && objMethodOld[id] == method) continue;

			if(!(method in objComponentOfMethod)){
				objComponentOfMethod[method] = getComponentsOfMethod(method);
			}

			newRec.setSublistValue({sublistId: SUBLIST_DETAIL, fieldId: "custrecord_scv_elct_component_d", line: i, value: objComponentOfMethod[method]});
		}
	}

	const throwError = (_arrMessage) =>{
		throw error.create({name: "SCV_EST_LC_TEMP_INVALID", message: _arrMessage.join("<br/>"), notifyOff: true});
	}

	//#region Client Script

	/**
	 * Truy cập field của dòng detail: sublist Detail trên form Template hoặc form Template Detail mở riêng
	 */
	const getDetailAccessor = (_curRec, _sublistId) =>{
		if(_sublistId == SUBLIST_DETAIL){
			return {
				getValue: (_fieldId) => _curRec.getCurrentSublistValue({sublistId: SUBLIST_DETAIL, fieldId: _fieldId}),
				getText: (_fieldId) => _curRec.getCurrentSublistText({sublistId: SUBLIST_DETAIL, fieldId: _fieldId}),
				setValue: (_fieldId, _value) => _curRec.setCurrentSublistValue({sublistId: SUBLIST_DETAIL, fieldId: _fieldId, value: _value, ignoreFieldChange: true}),
				getField: (_fieldId) => _curRec.getSublistField({sublistId: SUBLIST_DETAIL, fieldId: _fieldId, line: _curRec.getCurrentSublistIndex({sublistId: SUBLIST_DETAIL})}),
			};
		}
		return {
			getValue: (_fieldId) => _curRec.getValue(_fieldId),
			getText: (_fieldId) => _curRec.getText(_fieldId),
			setValue: (_fieldId, _value) => _curRec.setValue({fieldId: _fieldId, value: _value, ignoreFieldChange: true}),
			getField: (_fieldId) => _curRec.getField({fieldId: _fieldId}),
		};
	}

	const setFieldDisabled = (_objAccessor, _fieldId, _isDisabled) =>{
		try{
			let objField = _objAccessor.getField(_fieldId);
			if(!!objField) objField.isDisabled = _isDisabled;
		}catch(e){
			console.log("setFieldDisabled", _fieldId, e);
		}
	}

	/**
	 * 2.3 Bảng V1: Calculation Type => xóa trắng / khóa Amount, Unit Price; 2.6 khóa Component
	 */
	const applyDetailFieldState = (_objAccessor, _isClear) =>{
		let calType = _objAccessor.getValue("custrecord_scv_elct_amt_rate_d");

		let isDisableAmt = calType == constByAmtUnitPrice.Records.UnitPrice.ID || calType == constByAmtUnitPrice.Records.Apply.ID;
		let isDisableRate = calType == constByAmtUnitPrice.Records.Amount.ID || calType == constByAmtUnitPrice.Records.Apply.ID;

		if(_isClear){
			if(isDisableAmt) _objAccessor.setValue("custrecord_scv_elct_amt_d", "");
			if(isDisableRate) _objAccessor.setValue("custrecord_scv_elct_rate_d", "");
		}

		setFieldDisabled(_objAccessor, "custrecord_scv_elct_amt_d", isDisableAmt);
		setFieldDisabled(_objAccessor, "custrecord_scv_elct_rate_d", isDisableRate);
		setFieldDisabled(_objAccessor, "custrecord_scv_elct_component_d", true);
	}

	/**
	 * Template (pageInit / lineInit): khóa Amount, Unit Price theo Calculation Type và khóa Component trên dòng hiện tại của sublist Detail
	 */
	const disableSublistDetailFieldByCalType = (scriptContext) =>{
		if(!!scriptContext.sublistId && scriptContext.sublistId != SUBLIST_DETAIL) return;

		applyDetailFieldState(getDetailAccessor(scriptContext.currentRecord, SUBLIST_DETAIL), false);
	}

	/**
	 * Template fieldChanged: Calculation Type trên sublist Detail (2.3). Landed Cost Allocation Method do setComponentByMethodChanged xử lý
	 */
	const clearSublistDetailAmtRateByCalType = (scriptContext) =>{
		if(scriptContext.sublistId != SUBLIST_DETAIL || scriptContext.fieldId != "custrecord_scv_elct_amt_rate_d") return;

		applyDetailFieldState(getDetailAccessor(scriptContext.currentRecord, SUBLIST_DETAIL), true);
	}

	const validateSublistDetailLineR1R2 = (scriptContext) =>{
		if(scriptContext.sublistId != SUBLIST_DETAIL) return true;

		let curRec = scriptContext.currentRecord;
		let objAccessor = getDetailAccessor(curRec, SUBLIST_DETAIL);

		let objLine = getDetailLineFromAccessor(objAccessor);

		let msgR2 = constLCTmplD.getMessageR2(objLine);
		if(!!msgR2){
			alert(msgR2);
			return false;
		}

		let indexCurrent = curRec.getCurrentSublistIndex({sublistId: SUBLIST_DETAIL});
		let sizeSublist = curRec.getLineCount({sublistId: SUBLIST_DETAIL});
		for(let i = 0; i < sizeSublist; i++){
			if(i == indexCurrent) continue;

			let costCate = curRec.getSublistValue({sublistId: SUBLIST_DETAIL, fieldId: "custrecord_scv_elct_cost_cate_d", line: i});
			let loc = curRec.getSublistValue({sublistId: SUBLIST_DETAIL, fieldId: "custrecord_scv_elct_loc_d", line: i});

			if(constLCTmplD.getKeyR1(costCate, loc) == constLCTmplD.getKeyR1(objLine.costCate, objLine.loc)){
				alert(constLCTmplD.getMessageR1(objLine.costCateText, objLine.locText));
				return false;
			}
		}

		return true;
	}

	/**
	 * Template saveRecord: R3 + R2, R1 toàn bộ sublist Detail
	 */
	const validateTempBeforeSave = (scriptContext) =>{
		let curRec = scriptContext.currentRecord;

		let arrMessage = [];

		let msgR3 = constLCTmpl.getMessageR3(curRec.getValue("custrecord_scv_elct_fr_dte"), curRec.getValue("custrecord_scv_elct_to_dte"));
		if(!!msgR3) arrMessage.push(msgR3);

		arrMessage = arrMessage.concat(getMessageSublistR1R2(curRec));

		if(arrMessage.length > 0){
			alert(arrMessage.join("\n"));
			return false;
		}
		return true;
	}

	/**
	 * Template Detail: pageInit, khóa field theo Calculation Type, khóa Component
	 */
	const disableDetailFieldByCalType = (scriptContext) =>{
		applyDetailFieldState(getDetailAccessor(scriptContext.currentRecord), false);
	}

	/**
	 * Template Detail fieldChanged: Landed Cost Allocation Method => Component (2.6); Calculation Type (2.3)
	 */
	const setDetailFieldByMethodCalType = (scriptContext) =>{
		if(!!scriptContext.sublistId) return;

		let objAccessor = getDetailAccessor(scriptContext.currentRecord);

		if(scriptContext.fieldId == "custrecord_scv_elct_allo_method_d"){
			objAccessor.setValue("custrecord_scv_elct_component_d", getComponentsOfMethod(objAccessor.getValue("custrecord_scv_elct_allo_method_d")));
		}else if(scriptContext.fieldId == "custrecord_scv_elct_amt_rate_d"){
			applyDetailFieldState(objAccessor, true);
		}
	}

	/**
	 * Template Detail saveRecord: R2
	 */
	const validateDetailBeforeSave = (scriptContext) =>{
		let msgR2 = constLCTmplD.getMessageR2(getDetailLineFromAccessor(getDetailAccessor(scriptContext.currentRecord)));
		if(!!msgR2){
			alert(msgR2);
			return false;
		}
		return true;
	}

	const getDetailLineFromAccessor = (_objAccessor) =>{
		return {
			calType: _objAccessor.getValue("custrecord_scv_elct_amt_rate_d"),
			amount: _objAccessor.getValue("custrecord_scv_elct_amt_d"),
			rate: _objAccessor.getValue("custrecord_scv_elct_rate_d"),
			costCate: _objAccessor.getValue("custrecord_scv_elct_cost_cate_d"),
			costCateText: _objAccessor.getText("custrecord_scv_elct_cost_cate_d"),
			loc: _objAccessor.getValue("custrecord_scv_elct_loc_d"),
			locText: _objAccessor.getText("custrecord_scv_elct_loc_d"),
		};
	}

	//#endregion

	//#region Rule

	/**
	 * R2 + R1 cho toàn bộ sublist Detail của Template (gom lỗi kèm số dòng)
	 */
	const getMessageSublistR1R2 = (_rec) =>{
		let arrMessage = [];
		let objKeyR1 = {};

		const getSublistValue = (_fieldId, _line) => _rec.getSublistValue({sublistId: SUBLIST_DETAIL, fieldId: _fieldId, line: _line});
		const getSublistText = (_fieldId, _line) =>{
			try{
				return _rec.getSublistText({sublistId: SUBLIST_DETAIL, fieldId: _fieldId, line: _line});
			}catch(e){
				return getSublistValue(_fieldId, _line);
			}
		}

		let sizeSublist = _rec.getLineCount({sublistId: SUBLIST_DETAIL});
		for(let i = 0; i < sizeSublist; i++){
			let lineNo = i + 1;

			let objLine = {
				calType: getSublistValue("custrecord_scv_elct_amt_rate_d", i),
				amount: getSublistValue("custrecord_scv_elct_amt_d", i),
				rate: getSublistValue("custrecord_scv_elct_rate_d", i),
				costCate: getSublistValue("custrecord_scv_elct_cost_cate_d", i),
				loc: getSublistValue("custrecord_scv_elct_loc_d", i),
			};

			let msgR2 = constLCTmplD.getMessageR2(objLine);
			if(!!msgR2) arrMessage.push(`Line ${lineNo}: ${msgR2}`);

			let keyR1 = constLCTmplD.getKeyR1(objLine.costCate, objLine.loc);
			if(keyR1 in objKeyR1){
				let msgR1 = constLCTmplD.getMessageR1(getSublistText("custrecord_scv_elct_cost_cate_d", i), getSublistText("custrecord_scv_elct_loc_d", i));
				arrMessage.push(`Line ${lineNo}: ${msgR1}`);
			}else{
				objKeyR1[keyR1] = lineNo;
			}
		}

		return arrMessage;
	}

	//#endregion

	//#region User Event

	const addButtonMakeCopy = (scriptContext) =>{
		if(scriptContext.type != "view") return;

		let newRec = scriptContext.newRecord;

		let urlCopy = url.resolveRecord({
			recordType: newRec.type,
			isEditMode: true,
			params: {scv_copy_id: newRec.id},
		});

		scriptContext.form.addButton({
			id: "custpage_scv_btn_make_copy",
			label: "Make Copy",
			functionName: "window.location.assign('" + urlCopy + "');",
		});
	}

	const copyTempBeforeLoad = (scriptContext) =>{
		if(scriptContext.type != "create") return;

		let sourceId = scriptContext.request?.parameters?.scv_copy_id;
		if(!sourceId) return;

		let newRec = scriptContext.newRecord;
		let sourceRec = record.load({type: constLCTmpl.TYPE, id: sourceId});

		[
			"custrecord_scv_elct_fr_dte",
			"custrecord_scv_elct_to_dte",
			"custrecord_scv_elct_sub",
			"custrecord_scv_elct_vendor",
			"custrecord_scv_elct_currency",
			"custrecord_scv_elct_name",
		].forEach(_fieldId =>{
			newRec.setValue({fieldId: _fieldId, value: sourceRec.getValue(_fieldId)});
		});

		let sizeSublist = sourceRec.getLineCount({sublistId: SUBLIST_DETAIL});
		for(let i = 0; i < sizeSublist; i++){
			newRec.insertLine({sublistId: SUBLIST_DETAIL, line: i});

			[
				"custrecord_scv_elct_cost_cate_d",
				"custrecord_scv_elct_amt_rate_d",
				"custrecord_scv_elct_allo_method_d",
				"custrecord_scv_elct_loc_d",
				"custrecord_scv_elct_rate_d",
				"custrecord_scv_elct_amt_d",
				"custrecord_scv_elct_component_d",
			].forEach(_fieldId =>{
				let value = sourceRec.getSublistValue({sublistId: SUBLIST_DETAIL, fieldId: _fieldId, line: i});
				if(value === "" || value === null || value === undefined) return;

				newRec.setSublistValue({sublistId: SUBLIST_DETAIL, fieldId: _fieldId, line: i, value: value});
			});
		}
	}

	/**
	 * Lấy giá trị field của record đang lưu; xedit chỉ có field vừa sửa => lookup giá trị cũ của các field còn lại
	 * @param {Object} _objFieldType {fieldId: "select" | "multiselect" | "date" | "checkbox" | "text"}
	 */
	const getRecordValues = (scriptContext, _objFieldType) =>{
		let newRec = scriptContext.newRecord;

		let objRes = {};
		let arrFieldLookup = [];

		let arrFieldNew = scriptContext.type == "xedit" ? newRec.getFields() : Object.keys(_objFieldType);
		for(let fieldId in _objFieldType){
			if(arrFieldNew.includes(fieldId)){
				objRes[fieldId] = newRec.getValue(fieldId);
			}else{
				arrFieldLookup.push(fieldId);
			}
		}

		if(arrFieldLookup.length > 0 && !!newRec.id){
			let objLookup = search.lookupFields({type: newRec.type, id: newRec.id, columns: arrFieldLookup});
			arrFieldLookup.forEach(_fieldId =>{
				let value = objLookup[_fieldId];
				switch(_objFieldType[_fieldId]){
					case "select":
						objRes[_fieldId] = (value || []).length > 0 ? value[0].value : "";
						break;
					case "multiselect":
						objRes[_fieldId] = (value || []).map(_objValue => _objValue.value);
						break;
					case "date":
						objRes[_fieldId] = !!value ? format.parse({value: value, type: format.Type.DATE}) : "";
						break;
					default:
						objRes[_fieldId] = value;
						break;
				}
			});
		}

		return objRes;
	}

	/**
	 * beforeSubmit Template Detail: copy Components khi tạo mới hoặc đổi method so với giá trị cũ
	 */
	const setComponentDetailBeforeSubmit = (scriptContext) =>{
		let newRec = scriptContext.newRecord;
		let oldRec = scriptContext.oldRecord;

		if(scriptContext.type == "xedit" && !newRec.getFields().includes("custrecord_scv_elct_allo_method_d")) return;

		let method = newRec.getValue("custrecord_scv_elct_allo_method_d");
		if(scriptContext.type != "create" && !!oldRec && oldRec.getValue("custrecord_scv_elct_allo_method_d") == method) return;

		newRec.setValue({fieldId: "custrecord_scv_elct_component_d", value: getComponentsOfMethod(method)});
	}

	/**
	 * Template beforeSubmit (chạy sau setComponentBeforeSubmit): R3 -> R2 -> R1 -> R4
	 */
	const validateTempBeforeSubmit = (scriptContext) =>{
		if(!["create", "edit", "xedit"].includes(scriptContext.type)) return;

		let newRec = scriptContext.newRecord;

		let objValue = getRecordValues(scriptContext, {
			isinactive: "checkbox",
			custrecord_scv_elct_fr_dte: "date",
			custrecord_scv_elct_to_dte: "date",
			custrecord_scv_elct_sub: "multiselect",
			custrecord_scv_elct_currency: "select",
			custrecord_scv_elct_vendor: "select",
		});

		let arrMessage = [];

		let msgR3 = constLCTmpl.getMessageR3(objValue.custrecord_scv_elct_fr_dte, objValue.custrecord_scv_elct_to_dte);
		if(!!msgR3) arrMessage.push(msgR3);

		if(scriptContext.type != "xedit"){
			arrMessage = arrMessage.concat(getMessageSublistR1R2(newRec));
		}

		if(arrMessage.length > 0) throwError(arrMessage);

		let subsidiary = objValue.custrecord_scv_elct_sub;
		let msgR4 = constLCTmpl.getMessageR4({
			id: newRec.id,
			isinactive: objValue.isinactive === true || objValue.isinactive === "T",
			currency: objValue.custrecord_scv_elct_currency,
			vendor: objValue.custrecord_scv_elct_vendor,
			subsidiary: Array.isArray(subsidiary) ? subsidiary.filter(_sub => !!_sub) : (!!subsidiary ? [subsidiary] : []),
			frDate: objValue.custrecord_scv_elct_fr_dte,
			toDate: objValue.custrecord_scv_elct_to_dte,
		});
		if(!!msgR4) throwError([msgR4]);
	}

	/**
	 * Template Detail beforeSubmit: set Component (2.6) -> R2 -> R1
	 */
	const setComponentValidateDetailBeforeSubmit = (scriptContext) =>{
		if(!["create", "edit", "xedit"].includes(scriptContext.type)) return;

		let newRec = scriptContext.newRecord;

		setComponentDetailBeforeSubmit(scriptContext);

		let objValue = getRecordValues(scriptContext, {
			isinactive: "checkbox",
			custrecord_scv_elct_temp_d: "select",
			custrecord_scv_elct_amt_rate_d: "select",
			custrecord_scv_elct_amt_d: "text",
			custrecord_scv_elct_rate_d: "text",
			custrecord_scv_elct_cost_cate_d: "select",
			custrecord_scv_elct_loc_d: "select",
		});

		let msgR2 = constLCTmplD.getMessageR2({
			calType: objValue.custrecord_scv_elct_amt_rate_d,
			amount: objValue.custrecord_scv_elct_amt_d,
			rate: objValue.custrecord_scv_elct_rate_d,
		});
		if(!!msgR2) throwError([msgR2]);

		let isInactive = objValue.isinactive === true || objValue.isinactive === "T";
		let objDetail = {
			id: newRec.id,
			temp: objValue.custrecord_scv_elct_temp_d,
			costCate: objValue.custrecord_scv_elct_cost_cate_d,
			loc: objValue.custrecord_scv_elct_loc_d,
		};
		if(!isInactive && constLCTmplD.isDuplicateR1(objDetail)){
			let costCateText = objDetail.costCate, locText = objDetail.loc;
			try{
				if(!!objDetail.costCate) costCateText = search.lookupFields({type: "costcategory", id: objDetail.costCate, columns: ["name"]}).name;
				if(!!objDetail.loc) locText = search.lookupFields({type: "location", id: objDetail.loc, columns: ["name"]}).name;
			}catch(e){
				log.error("setComponentValidateDetailBeforeSubmit lookup text", e);
			}
			throwError([constLCTmplD.getMessageR1(costCateText, locText)]);
		}
	}

	//#endregion

    return {
		getComponentsOfMethod,
		setComponentByMethodChanged,
		setComponentBeforeSubmit,
		addButtonMakeCopy,
		copyTempBeforeLoad,
		disableSublistDetailFieldByCalType,
		clearSublistDetailAmtRateByCalType,
		validateSublistDetailLineR1R2,
		validateTempBeforeSave,
		validateTempBeforeSubmit,
		disableDetailFieldByCalType,
		setDetailFieldByMethodCalType,
		validateDetailBeforeSave,
		setComponentValidateDetailBeforeSubmit,
    };
});
