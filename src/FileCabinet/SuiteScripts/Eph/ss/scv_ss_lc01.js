/**
 * Nội dung: LC01 - Estimated Landed Cost khi tạo Item Receipt (chạy qua Queue Job từ UE Item Receipt)
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC01 v2 - Estimated Landed Cost theo Container No, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define([
	'N/runtime',
	'../common/scv_common_lc01.js',
	'../cons/scv_cons_format.js',
	'../cons/scv_cons_queue_job.js',
],
	(
		runtime,
		commonLC01,
		constFormat,
		constQueueJob,
	) => {
		//Usage tối thiểu cho 1 Item Receipt: load + save IR, cộng thêm theo số dòng Landed Cost Application
		const MIN_USAGE_PER_IR = 50;
		const USAGE_PER_ROW = 10;

		const updateNote = (_note) =>{
			try{
				let curScript = runtime.getCurrentScript();

				constQueueJob.updateNoteQueueJob(curScript.id, curScript.deploymentId, _note);
			}
			catch(err){
				log.error("ERROR: updateNote", err);
			}
		}

		/**
		 * Params Input (custscript_scv_ss_lc01_params): JSON {item_receipt, custpage_subsidiary, custpage_cont_no}
		 * B1 -> B8 giống Map/Reduce LC01, tính trên toàn bộ IR cùng Container
		 * Không đủ usage => dừng, các IR chưa chạy giữ Est LC Done = F để deploy schedule của Map/Reduce LC01 chạy bù
		 */
		const execute = (scriptContext) => {
			let curScript = runtime.getCurrentScript();

			try{
				let paramsInput = curScript.getParameter({name: "custscript_scv_ss_lc01_params"});
				paramsInput = !!paramsInput ? JSON.parse(paramsInput) : {};

				if(!paramsInput.custpage_cont_no){
					throw new Error("Missing Container No.");
				}

				let arrCont = commonLC01.getDataContainerToRun({
					custpage_subsidiary: paramsInput.custpage_subsidiary,
					custpage_cont_no: paramsInput.custpage_cont_no,
				});

				updateNote(`Start Date: ${constFormat.formatDateTime(new Date())}\nItem Receipt: ${paramsInput.item_receipt}, Container: ${arrCont.length}`);

				//"Stop: ..." được show rút gọn tại beforeLoad của IR (scv_common_lc01.showMessage)
				if(arrCont.length == 0){
					updateNote("Stop: Container is not in LC01.6 (Est LC Done, or missing Shipping Vendor/Container No).");
				}

				let isStop = false;

				for(let i = 0; i < arrCont.length && !isStop; i++){
					let objCont = arrCont[i];

					let arrItemReceipt = [];
					try{
						arrItemReceipt = commonLC01.calcEstLandedCostOfContainer(objCont);
					}
					catch(err){
						log.error("ERROR: calcEstLandedCostOfContainer - " + objCont.cont_no, err);
						updateNote(`Error: Container ${objCont.cont_no} - ${err.message || err.toString()}`);

						objCont.item_receipts.forEach(_itemReceipt => commonLC01.setEstLCDone(_itemReceipt, false));
						continue;
					}

					for(let j = 0; j < arrItemReceipt.length; j++){
						let objIR = arrItemReceipt[j];

						if(curScript.getRemainingUsage() < MIN_USAGE_PER_IR + objIR.rows.length * USAGE_PER_ROW){
							isStop = true;
							updateNote(`Stop: not enough usage, ${arrItemReceipt.length - j} Item Receipt(s) of Container ${objCont.cont_no} will be run by schedule.`);
							break;
						}

						try{
							commonLC01.setEstLandedCostOfItemReceipt(objIR);
						}
						catch(err){
							log.error("ERROR: setEstLandedCostOfItemReceipt - " + objIR.item_receipt, err);
							updateNote(`Error: IR ${objIR.item_receipt} - ${err.message || err.toString()}`);

							commonLC01.setEstLCDone(objIR.item_receipt, false);
						}
					}
				}
			}
			catch(err){
				log.error("ERROR: Try-Catch-execute", err);

				updateNote("Error: " + (err.message || err.toString()));
			}

			//Các job Pending khác là của IR khác => không cancel
			constQueueJob.completeQueueJob(curScript.id, curScript.deploymentId, "End Date: " + constFormat.formatDateTime(new Date()), false);
		}

		return {execute};

	});
