/**
 * Nội dung: 
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init & create file
 */
define([],
() => {
	const TYPE = "customrecord_scv_landed_cost_allo_method";

	const Records = {
		M3: {
			ID: 1,
			NAME: "M3",
		},
		Value: {
			ID: 2,
			NAME: "Value",
		},
		Quantity: {
			ID: 3,
			NAME: "Quantity",
		},
		ImportDuty: {
			ID: 4,
			NAME: "Import Duty",
		},
		SST: {
			ID: 5,
			NAME: "SST",
		},
	};

    return {
		TYPE,
		Records,
    };
});
