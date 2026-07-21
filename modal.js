// modal.js

let modal;

export function initModal(){

    modal = document.getElementById("transactionModal");

    document
        .getElementById("closeModal")
        .addEventListener(
            "click",
            closeModal
        );

}

export function openModal(type){

    document.getElementById(
        "transactionTitle"
    ).textContent = type;

    modal.showModal();

}

export function closeModal(){

    modal.close();

}

export async function saveTransaction(
    supabase
){

    const item =
        document.getElementById(
            "modalItem"
        ).value;

    const qty =
        Number(
            document.getElementById(
                "modalQty"
            ).value
        );

    const location =
        document.getElementById(
            "modalLocation"
        ).value;

    const date =
        document.getElementById(
            "modalDate"
        ).value;

    const type =
        document.getElementById(
            "transactionTitle"
        ).textContent;

    const { error } =
        await supabase
        .from("transactions")
        .insert({

            item_id:item,

            quantity:qty,

            occurred_on:date,

            location_id:location,

            type:type

        });

    if(error){

        alert(error.message);

        return;

    }

    modal.close();

    alert("Transaction Saved!");

}