/**
 * Nội dung: LC01 - Estimated Landed Cost (chạy thủ công Map/Reduce LC01 theo Container No)
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC01 v2 - Estimated Landed Cost chạy schedule theo Container No, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([
	'N/runtime',
	'N/query',
	'../common/scv_common_lc01.js',
	'../cons/scv_cons_form.js',
	'../cons/scv_cons_format.js',
	'../cons/scv_cons_queue_job.js',
	'../cons/scv_cons_search_lc01_01.js',
	'../cons/scv_cons_search_lc01_02.js',
	'../cons/scv_cons_search_lc01_04.js',
	'../cons/scv_cons_search_lc01_05.js',
	'../cons/scv_cons_search_lc01_06.js',
],
	(
		runtime,
		query,
		commonLC01,
		constForm,
		constFormat,
		constQueueJob,
		searchLC0101,
		searchLC0102,
		searchLC0104,
		searchLC0105,
		searchLC0106,
	) => {
		const CurrentScript = {
			ID: "customscript_scv_sl_lc01",
			DEPLOYID_UI: "customdeploy_scv_sl_lc01",
			DEPLOYID_DATA: "customdeploy_scv_sl_lc01_svc"
		}

		const JobScript = {
			TYPE: "MAP_REDUCE",
			ID: "customscript_scv_mr_lc01",
			DEPLOYID: "customdeploy_scv_mr_lc01",
			PARAMSID: "custscript_scv_mr_lc01_params"
		}

		const MAX_VALUES_FILTER = 1000;

		const DX_CONT = "custpage_dx_cont";
		const DX_EST_LC = "custpage_dx_est_lc";

		const onRequest = (context) => {
			constForm.setContext(context);
			constForm.setServiceScript(CurrentScript.ID, CurrentScript.DEPLOYID_DATA);

			let request = context.request;
			let params = request.parameters;

			let curScript = runtime.getCurrentScript();

			if(curScript.deploymentId == CurrentScript.DEPLOYID_DATA){
				let objResponse = {data: []};

				switch(params.action){
					case "getDataSource":
						objResponse.data = getDataSource(params);
						break;
					case "getDataCalc":
						objResponse.data = getDataCalc(params);
						break;
					case "submitResult":
						objResponse.data = submitResult(params);
						break;
				}

				constForm.write(objResponse);
			}else{
				if(request.method == "GET"){
					onCreateFormUI(params);

					constForm.writePage();
				}
			}
		}

		const onCreateFormUI = (_params) =>{
			constForm.createForm("Estimated Landed Cost", "../cssl/scv_cs_sl_lc01.js");

			constForm.addPageLink([
				searchLC0106.ID, searchLC0102.ID, searchLC0101.ID, searchLC0104.ID, searchLC0105.ID
			], true);

			constForm.addButton({id: "custpage_btn_submit", label: "Submit", functionName: "submitResult()"},{
				styleSubmit: true
			});
			constForm.addButton({id: "custpage_btn_search", label: "Search", functionName: "searchResult()"});

			let objPopupQueue = constQueueJob.getPopupQueueJobStatus(JobScript.ID, JobScript.DEPLOYID);
			constForm.addButton({id: "custpage_btn_queue", label: "Queue Job", functionName: `openStatusQueue('${objPopupQueue.url}', ${objPopupQueue.width}, ${objPopupQueue.height}, '${objPopupQueue.title}')`});

			onCreateFormFilter(_params);
			onCreateFormResult(_params);
		}

		const onCreateFormFilter = (_params) =>{
			let today = new Date();

			let filterGrp = constForm.addFieldGroup({id: "fieldgrp_filter", label: "Filter"});

			constForm.addField({
				id: "custpage_subsidiary", label: "Subsidiary", container: filterGrp.id,
				type: "select", source: "subsidiary",
			}, true, {
				defaultValue: _params.custpage_subsidiary || runtime.getCurrentUser().subsidiary
			});
			constForm.addField({
				id: "custpage_cont_no", label: "Container No", container: filterGrp.id,
				type: "multiselect", source: "customrecord_scv_cont_no",
			}, false, {
				defaultValue: !!_params.custpage_cont_no ? _params.custpage_cont_no.split(",") : []
			});
			constForm.addField({
				id: "custpage_fromdate", label: "From Date (IR)", container: filterGrp.id,
				type: "date",
			}, false, {
				layoutType: "startrow",
				defaultValue: _params.custpage_fromdate || constFormat.formatDate(new Date(today.getFullYear(), today.getMonth(), 1))
			});
			constForm.addField({
				id: "custpage_todate", label: "To Date (IR)", container: filterGrp.id,
				type: "date",
			}, false, {
				layoutType: "endrow",
				defaultValue: _params.custpage_todate || constFormat.formatDate(new Date(today.getFullYear(), today.getMonth() + 1, 0))
			});
			constForm.addField({
				id: "custpage_note", label: "Note", container: filterGrp.id,
				type: "inlinehtml",
			}, false, {
				defaultValue: `<div style="color: #666; padding-top: 6px;">
					Search: Item Receipts created today or not yet Est LC Done (LC01.6), grouped by Container No.<br>
					Calculate: preview only, no data is saved. Submit: create Queue Job to run Map/Reduce LC01 for selected Containers.
				</div>`
			});
		}

		const onCreateFormResult = (_params) =>{
			let contTab = constForm.addTab({id: "tab_cont", label: "Container"});
			let estLCTab = constForm.addTab({id: "tab_est_lc", label: "Estimated Landed Cost"});

			let fmtAmount = constFormat.getTemplateFormatNumber(2);
			let fmtExchangeRate = constFormat.getMaskFormatExchangeRate();

			//Header filter, search, export Excel: mặc định của DataGrid; nút Mark All/Unmark All/Calculate thêm vào toolbar tại client
			constForm.addGridDx({
				id: DX_CONT,
				type: "grid",
				label: "Container",
				tab: contTab.id,
				optionsDx: {
					selection: {mode: "multiple", selectAllMode: "allPages", showCheckBoxesMode: "always"},
				},
				columns: [
					{dataField: "custpage_col_cont_no", caption: "Container No", dataType: "string"},
					{dataField: "custpage_col_subsidiary", caption: "Subsidiary", dataType: "string"},
					{dataField: "custpage_col_shipping_vendor", caption: "Shipping Vendor", dataType: "string"},
					{dataField: "custpage_col_trandate", caption: "Date (IR match template)", dataType: "string"},
					{dataField: "custpage_col_currency", caption: "Currency", dataType: "string"},
					{dataField: "custpage_col_location", caption: "Location", dataType: "string"},
					{dataField: "custpage_col_count_ir", caption: "Count Item Receipt", dataType: "number"},
					{dataField: "custpage_col_ir", caption: "Item Receipt", dataType: "string"},
				]
			});

			//Group theo Container No
			constForm.addGridDx({
				id: DX_EST_LC,
				type: "grid",
				label: "Estimated Landed Cost",
				tab: estLCTab.id,
				columns: [
					{dataField: "custpage_col_cont_no", caption: "Container No", dataType: "string", groupIndex: 0},
					{dataField: "custpage_col_tranid", caption: "Item Receipt", dataType: "string"},
					{dataField: "custpage_col_line", caption: "Line Key", dataType: "number"},
					{dataField: "custpage_col_item", caption: "Item", dataType: "string"},
					{dataField: "custpage_col_cost_cate", caption: "Cost Category", dataType: "string"},
					{dataField: "custpage_col_amount", caption: "Amount (IR Currency)", dataType: "number", format: fmtAmount},
					{dataField: "custpage_col_exchangerate", caption: "Exchange Rate", dataType: "number", format: fmtExchangeRate},
					{dataField: "custpage_col_amount_base", caption: "Amount (Base)", dataType: "number", format: fmtAmount},
					{dataField: "custpage_col_action", caption: "LC Application", dataType: "string"},
					{dataField: "custpage_col_template", caption: "Est LC Template", dataType: "string"},
					{dataField: "custpage_col_note", caption: "Note", dataType: "string"},
				]
			});
		}

		/**
		 * @returns {Object} key là id, value là _column
		 */
		const getDataName = (_table, _column, _arrId = []) =>{
			let objResult = {};

			let arrId = [...new Set(_arrId.map(_id => _id * 1).filter(_id => !!_id))];

			while(arrId.length > 0){
				let resultSQL = query.runSuiteQL({
					query: `SELECT id, ${_column} AS name
						FROM ${_table}
						WHERE id IN (${arrId.splice(0, MAX_VALUES_FILTER).join(",")})`
				}).asMappedResults();

				resultSQL.forEach(_objRes => {
					objResult[_objRes.id] = _objRes.name;
				});
			}

			return objResult;
		}

		/**
		 * SS00 (LC01.6) theo filter, bổ sung Document Number của IR
		 */
		const getDataSource = (_params) =>{
			let objRes = searchLC0106.getDataSourceFetchPage(_params);
			
			let objTranId = getDataName("transaction", "tranid", objRes.arrResult.map(_objRes => _objRes._1_id));
			
			objRes.arrResult.forEach(_objRes => {
				_objRes.tranid = objTranId[_objRes._1_id] || _objRes._1_id;
			});

			return objRes;
		}

		/**
		 * Tính thử Estimated Landed Cost cho 1 Container (không ghi dữ liệu)
		 * @param {String} _params.custpage_cont_no : 1 Container No
		 */
		const getDataCalc = (_params) =>{
			let objResponse = {arrResult: [], info: {}, msg: "", cont_no: _params.custpage_cont_no};

			try{
				let arrCont = commonLC01.getDataContainerToRun({
					custpage_subsidiary: _params.custpage_subsidiary,
					custpage_cont_no: _params.custpage_cont_no,
				});
				if(arrCont.length == 0){
					objResponse.msg = "Container is no longer in LC01.6 (Est LC Done).";
					return objResponse;
				}

				let arrItemReceipt = commonLC01.calcEstLandedCostOfContainer(arrCont[0]);

				let arrRow = [];
				arrItemReceipt.forEach(_objIR => {
					if(_objIR.rows.length == 0){
						arrRow.push({objIR: _objIR, objRow: null});
						return;
					}

					_objIR.rows.forEach(_objRow => arrRow.push({objIR: _objIR, objRow: _objRow}));
				});

				let objTranId = getDataName("transaction", "tranid", arrItemReceipt.map(_objIR => _objIR.item_receipt));
				let objItem = getDataName("item", "itemid", arrRow.map(_obj => _obj.objRow?.item));
				let objCostCate = getDataName("costcategory", "name", arrRow.map(_obj => _obj.objRow?.cost_cate));
				let objTemplate = getDataName("customrecord_scv_est_landed_cost_temp", "name", arrItemReceipt.map(_objIR => _objIR.template_id));
				let objContNo = getDataName("customrecord_scv_cont_no", "name", [arrCont[0].cont_no]);

				objResponse.arrResult = arrRow.map(({objIR, objRow}) => ({
					cont_no: objIR.cont_no,
					cont_no_display: objContNo[objIR.cont_no] || objIR.cont_no,
					item_receipt: objIR.item_receipt,
					tranid: objTranId[objIR.item_receipt] || objIR.item_receipt,
					template_display: objTemplate[objIR.template_id] || "",
					exchangerate: objIR.exchangerate,
					line: objRow?.line ?? "",
					item_display: objItem[objRow?.item] || "",
					cost_cate_display: objCostCate[objRow?.cost_cate] || "",
					amount: objRow?.amount ?? null,
					amount_base: !!objRow ? constFormat.roundNumber(objRow.amount * objIR.exchangerate, 2) : null,
					action: !objRow ? "" : (!!objRow.est_id ? "Update (id: " + objRow.est_id + ")" : "Create"),
					note: !objRow ? "No Estimated Landed Cost, only set Est LC Done = T" : "",
				}));
			}
			catch(err){
				objResponse.msg = err.message || err.toString();
				log.error("ERROR: getDataCalc - " + _params.custpage_cont_no, err);
			}

			return objResponse;
		}

		/**
		 * Tạo Queue Job, Map/Reduce LC01 (deploy manual) chạy cho các Container được chọn
		 * @param {String} _params.custpage_cont_no : các Container No được chọn, phân cách bởi dấu ,
		 */
		const submitResult = (_params) =>{
			let objResponse = {
				success: true,
				msg: "Success",
				queueId: "",
				popup: constQueueJob.getPopupQueueJobStatus(JobScript.ID, JobScript.DEPLOYID),
			};

			try{
				let arrContNo = (_params.custpage_cont_no || "").split(",").filter(_contNo => !!_contNo);
				if(arrContNo.length == 0){
					throw new Error("Must select at least one Container No.");
				}

				//Lưu file tạm để check data + Map/Reduce đọc lại theo id file (danh sách Container có thể dài)
				let fileSubmitId = commonLC01.createFileSubmit({
					custpage_subsidiary: _params.custpage_subsidiary,
					custpage_cont_no: arrContNo.join(","),
				});

				constQueueJob.setInfoJobScript(JobScript.TYPE, JobScript.ID, JobScript.DEPLOYID, JobScript.PARAMSID);

				objResponse.queueId = constQueueJob.createQueueJobScript(JSON.stringify({fileSubmitId: fileSubmitId}));
				if(!objResponse.queueId){
					throw new Error("Can not create Queue Job.");
				}

				constQueueJob.processQueueJobScript();
			}
			catch(err){
				objResponse.success = false;
				objResponse.msg = err.message || err.toString();
				log.error("ERROR: submitResult", err);
			}

			return objResponse;
		}

		return {onRequest}

	});
