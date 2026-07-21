// inventory.js

export function renderInventory(items) {

    const grid = document.getElementById("inventoryGrid");

    grid.innerHTML = "";

    if (!items.length) {

        grid.innerHTML = `
            <p>No inventory found.</p>
        `;

        return;

    }

    items.forEach(item => {

        const percent = Math.min(
            100,
            Math.round(
                (item.on_hand / (item.reorder_threshold * 3)) * 100
            )
        );

        let status = "Healthy";
        let color = "#2563eb";

        if (item.on_hand <= item.reorder_threshold) {

            status = "Low Stock";
            color = "#ef4444";

        } else if (
            item.on_hand <= item.reorder_threshold * 1.5
        ) {

            status = "Running Low";
            color = "#f59e0b";

        }

        grid.innerHTML += `

        <div class="inventory-card">

            <h3>${item.name}</h3>

            <div class="stock">

                ${item.on_hand}

            </div>

            <small>${status}</small>

            <div class="progress">

                <span
                    style="
                        width:${percent}%;
                        background:${color};
                    ">
                </span>

            </div>

        </div>

        `;

    });

}

export function searchInventory(keyword){

    keyword = keyword.toLowerCase();

    document
        .querySelectorAll(".inventory-card")
        .forEach(card=>{

            const name = card
                .querySelector("h3")
                .textContent
                .toLowerCase();

            card.style.display =
                name.includes(keyword)
                ? ""
                : "none";

        });

}