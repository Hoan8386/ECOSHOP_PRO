/**
 * Nội dung: LC02 - Landed Cost Allocation
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init & create file. FDD LC02 - Landed Cost Allocation, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjb1b)
 *  26 Nov 2026         Huy Pham                FDD Request No.6 - No.9: chuyển 2 tab sang DevExtreme DataGrid (filter theo cột, Export Excel, Mark All/Unmark All theo data sau filter), bỏ cột Allocated Amount tab Landed Cost Document
 */
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([
	'N/runtime',
	'../common/scv_common_lc02.js',
	'../cons/scv_cons_form.js',
	'../cons/scv_cons_format.js',
	'../cons/scv_cons_queue_job.js',
	'../cons/scv_cons_search_lc02_01.js',
	'../cons/scv_cons_search_lc02_02.js',
	'../cons/scv_cons_search_lc02_03.js',
],
	(
		runtime,
		commonLC02,
		constForm,
		constFormat,
		constQueueJob,
		searchLC0201,
		searchLC0202,
		searchLC0203,
	) => {
		const CurrentScript = {
			ID: "customscript_scv_sl_lc02",
			DEPLOYID_UI: "customdeploy_scv_sl_lc02",
			DEPLOYID_DATA: "customdeploy_scv_sl_lc02_svc"
		}

		const JobScript = {
			TYPE: "MAP_REDUCE",
			ID: "customscript_scv_mr_lc02",
			DEPLOYID: "customdeploy_scv_mr_lc02",
			PARAMSID: "custscript_scv_mr_lc02_params"
		}

		//Số dòng Landed Cost Application tối đa được xử lý trực tiếp ở Suitelet khi Submit
		const MAX_ROWS_SUBMIT_DIRECT = 5;

		const DX_LC_DOC = "custpage_dx_lcdoc";
		const DX_IR = "custpage_dx_ir";
		const PREFIX_COL_COST_CATE = "custpage_col_lc_";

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
						objResponse.data = searchLC0201.getDataSourceFetchPage(params);
						break;
					case "getDataAllocation":
						objResponse.data = getDataAllocation(params);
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
			constForm.createForm("Landed Cost Allocation", "../cssl/scv_cs_sl_lc02.js");

			constForm.addPageLink([
				searchLC0201.ID, searchLC0202.ID, searchLC0203.ID
			], true);

			constForm.addButton({id: "custpage_btn_submit", label: "Submit", functionName: "submitResult()"},{
				styleSubmit: true
			});
			constForm.addButton({id: "custpage_btn_search", label: "Search", functionName: "searchResult()"});

			let objPopupQueue = constQueueJob.getPopupQueueJobStatus(JobScript.ID, JobScript.DEPLOYID);
			constForm.addButton({id: "custpage_btn_queue", label: "Queue Job", functionName: `openStatusQueue('${objPopupQueue.url}', ${objPopupQueue.width}, ${objPopupQueue.height}, '${objPopupQueue.title}')`});

			let arrCostCate = commonLC02.getDataCostCategory();

			onCreateFormFilter(_params, arrCostCate);
			onCreateFormResult(_params, arrCostCate);
		}

		const onCreateFormFilter = (_params, _arrCostCate) =>{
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
				type: "select", source: "customrecord_scv_cont_no",
			}, false, {
				defaultValue: _params.custpage_cont_no
			});

			let filterLCDocGrp = constForm.addFieldGroup({id: "fieldgrp_filter_lcdoc", label: "Filter In Landed Cost Document"});

			constForm.addField({
				id: "custpage_vendor", label: "Vendor", container: filterLCDocGrp.id,
				type: "select", source: "vendor",
			}, false, {
				defaultValue: _params.custpage_vendor
			});
			constForm.addField({
				id: "custpage_fromdate", label: "From Date", container: filterLCDocGrp.id,
				type: "date",
			}, true, {
				layoutType: "startrow",
				defaultValue: _params.custpage_fromdate ||constFormat.formatDate(new Date(today.getFullYear(), today.getMonth(), 1))
			});
			constForm.addField({
				id: "custpage_todate", label: "To Date", container: filterLCDocGrp.id,
				type: "date",
			}, true, {
				layoutType: "endrow",
				defaultValue: _params.custpage_todate ||constFormat.formatDate(new Date(today.getFullYear(), today.getMonth() + 1, 0))
			});
			constForm.addField({
				id: "custpage_cost_cate", label: "Cost Category", container: filterLCDocGrp.id,
				type: "select",
			}, false, {
				lookup: {data: _arrCostCate},
				defaultValue: _params.custpage_cost_cate
			});
			constForm.addField({
				id: "custpage_tranid", label: "Document Number", container: filterLCDocGrp.id,
				type: "text",
			}, false, {
				defaultValue: _params.custpage_tranid
			});
		}

		const onCreateFormResult = (_params, _arrCostCate) =>{
			let resultGrp = constForm.addFieldGroup({id: "fieldgrp_result", label: "Result"});

			constForm.addField({
				id: "custpage_ttl_lcdoc_amt", label: "Total Landed Cost Document Amt", container: resultGrp.id,
				type: "currency",
			}, false, {
				displayType: "disabled"
			});
			constForm.addField({
				id: "custpage_ttl_ir_amt", label: "Total Item Receipt Allocation Amt", container: resultGrp.id,
				type: "currency",
			}, false, {
				displayType: "disabled"
			});

			let lcDocTab = constForm.addTab({id: "tab_lcdoc", label: "Landed Cost Document"});
			let irTab = constForm.addTab({id: "tab_ir", label: "Item Receipt Document"});

			let fmtAmount = constFormat.getTemplateFormatNumber(2);
			let fmtExchangeRate = constFormat.getMaskFormatExchangeRate();
			let fmtQuantity = constFormat.getMaskFormatQuantity();

			//Header filter, search, export Excel: mặc định của DataGrid; nút Mark All/Unmark All/Allocation thêm vào toolbar tại client
			constForm.addGridDx({
				id: DX_LC_DOC,
				type: "grid",
				label: "Landed Cost Document",
				tab: lcDocTab.id,
				optionsDx: {
					selection: {mode: "multiple", selectAllMode: "allPages", showCheckBoxesMode: "always"},
				},
				columns: [
					{dataField: "custpage_col_tranid", caption: "Document Number", dataType: "string"},
					{dataField: "custpage_col_trandate", caption: "Date", dataType: "string"},
					{dataField: "custpage_col_vendor", caption: "Vendor", dataType: "string"},
					{dataField: "custpage_col_currency", caption: "Currency", dataType: "string"},
					{dataField: "custpage_col_exchangerate", caption: "Exchange Rate", dataType: "number", format: fmtExchangeRate},
					{dataField: "custpage_col_cont_no", caption: "Container No", dataType: "string"},
					{dataField: "custpage_col_memo", caption: "Memo", dataType: "string"},
					{dataField: "custpage_col_cost_cate", caption: "Landed Cost Category", dataType: "string"},
					{dataField: "custpage_col_allo_method", caption: "Allocation Method", dataType: "string"},
					{dataField: "custpage_col_fxamt", caption: "Total Amt (FC)", dataType: "number", format: fmtAmount},
					{dataField: "custpage_col_amt", caption: "Total Amount", dataType: "number", format: fmtAmount},
				]
			});

			constForm.addField({
				id: "custpage_ir_warning", label: "Warning", container: irTab.id,
				type: "inlinehtml",
			}, false, {
				defaultValue: `<div id="custpage_ir_warning_msg" style="display: none; color: #D7373F; font-weight: bold; padding: 6px 0;">
					Warning: There are missing Import Duty Rate or SST Rate, please recheck data
				</div>`
			});

			//Mỗi Cost Category 1 cột Allocated Amount (ẩn), client chỉ hiển thị các cột của Cost Category được chọn tại Tab 1
			let columnsCostCate = _arrCostCate.map(_objCostCate => ({
				dataField: PREFIX_COL_COST_CATE + _objCostCate.id,
				caption: _objCostCate.name + " Allocated Amount",
				dataType: "number",
				format: fmtAmount,
				visible: false,
			}));

			//Group theo Container No, tổng Allocated Amount của từng Container No: summary.groupItems set tại client
			constForm.addGridDx({
				id: DX_IR,
				type: "grid",
				label: "Item Receipt Document",
				tab: irTab.id,
				columns: [
					{dataField: "custpage_col_cont_no", caption: "Container No", dataType: "string", groupIndex: 0},
					{dataField: "custpage_col_tranid", caption: "Document Number", dataType: "string"},
					{dataField: "custpage_col_trandate", caption: "Date", dataType: "string"},
					{dataField: "custpage_col_vendor", caption: "Vendor", dataType: "string"},
					{dataField: "custpage_col_currency", caption: "Currency", dataType: "string"},
					{dataField: "custpage_col_exchangerate", caption: "Exchange Rate", dataType: "number", format: fmtExchangeRate},
					{dataField: "custpage_col_item", caption: "Item", dataType: "string"},
					{dataField: "custpage_col_importduty", caption: "Import Duty Rate", dataType: "string"},
					{dataField: "custpage_col_sst", caption: "SST Rate", dataType: "string"},
					{dataField: "custpage_col_memo", caption: "Memo", dataType: "string"},
					{dataField: "custpage_col_quantity", caption: "Quantity", dataType: "number", format: fmtQuantity},
					{dataField: "custpage_col_ttl_cbm", caption: "Total CBM", dataType: "number", format: fmtQuantity},
					{dataField: "custpage_col_fxamt", caption: "Total Value (FC)", dataType: "number", format: fmtAmount},
					{dataField: "custpage_col_amt", caption: "Total Value", dataType: "number", format: fmtAmount},
					...columnsCostCate
				]
			});
		}

		const getDataAllocation = (_params) =>{
			let objResponse = {
				success: true,
				msg: "",
				arrIRLine: [],
				arrLCDoc: [],
				isMissingRate: false,
			};

			try{
				let arrLCDoc = JSON.parse(_params.lcDocs || "[]");

				Object.assign(objResponse, commonLC02.getDataAllocation(_params, arrLCDoc));
			}
			catch(err){
				objResponse.success = false;
				objResponse.msg = err.message || err.toString();
				log.error("ERROR: getDataAllocation", err);
			}

			return objResponse;
		}

		/**
		 * Tạo Queue Job, phần tính toán & ghi dữ liệu do Map/Reduce xử lý
		 * @param {String} _params.lcDocs : JSON [{id, cont_no, cost_cate, allo_method, vendor}] các line Landed Cost Document được chọn
		 */
		const submitResult = (_params) =>{
			let objResponse = {
				success: true,
				msg: "Success",
				queueId: "",
				popup: constQueueJob.getPopupQueueJobStatus(JobScript.ID, JobScript.DEPLOYID),
			};

			try{
				let arrLCDoc = JSON.parse(_params.lcDocs || "[]");
				if(arrLCDoc.length == 0){
					throw new Error("Must select at least one line Landed Cost Document.");
				}

				let dataSubmit = {
					custpage_subsidiary: _params.custpage_subsidiary,
					lcDocs: arrLCDoc,
				};

				//HuyPQ: 20261123 - lưu file tạm để check data + sử dụng nếu dùng job
				let fileSubmitId = commonLC02.createFileSubmit(dataSubmit);

				//Ít data => xử lý trực tiếp, không qua Queue Job
				//countRow do client gửi lên chỉ để quyết định có tính thử hay không, số dòng thực tế được tính lại ở server
				if(_params.countRow * 1 > 0 && _params.countRow * 1 <= MAX_ROWS_SUBMIT_DIRECT){
					let objResSubmit = commonLC02.getDataSubmit(dataSubmit);
					if(objResSubmit.isMissingRate){
						throw new Error("There are missing Import Duty Rate or SST Rate, please recheck data");
					}

					if(objResSubmit.countRow <= MAX_ROWS_SUBMIT_DIRECT){
						let arrError = commonLC02.processDataSubmit(objResSubmit.arrData);
						if(arrError.length > 0){
							throw new Error(arrError.join("<br>"));
						}

						objResponse.isDirect = true;
						return objResponse;
					}
				}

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
