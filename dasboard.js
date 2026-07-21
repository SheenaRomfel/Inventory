// dashboard.js

export function renderStats(stock, locations) {

    const totalItems = stock.length;

    const totalStock = stock.reduce(
        (sum, item) => sum + item.on_hand,
        0
    );

    const lowStock = stock.filter(
        item => item.on_hand <= item.reorder_threshold
    ).length;

    document.getElementById("totalItems").textContent = totalItems;
    document.getElementById("totalStock").textContent = totalStock;
    document.getElementById("lowStock").textContent = lowStock;
    document.getElementById("totalLocations").textContent = locations.length;

}

export function renderAlerts(stock){

    const alerts = document.getElementById("alerts");

    const low = stock.filter(item =>
        item.on_hand <= item.reorder_threshold
    );

    if(low.length===0){

        alerts.innerHTML=`
            <div class="alert success">
                <strong>✅ Great!</strong>
                <span>All inventory levels are healthy.</span>
            </div>
        `;

        return;

    }

    alerts.innerHTML="";

    low.forEach(item=>{

        const status =
            item.on_hand===0
            ? "Out of Stock"
            : "Low Stock";

        alerts.innerHTML+=`

        <div class="alert red">

            <div>

                <h3>${item.name}</h3>

                <small>${item.on_hand} remaining</small>

            </div>

            <span>${status}</span>

        </div>

        `;

    });

}

export function renderInventory(stock){

    const grid=document.getElementById(
        "inventoryGrid"
    );

    grid.innerHTML="";

    stock.forEach(item=>{

        let percent=Math.min(
            100,
            Math.round(
                (item.on_hand/(item.reorder_threshold*3))*100
            )
        );

        if(percent<5) percent=5;

        let color="#2563eb";

        if(item.on_hand<=item.reorder_threshold){

            color="#ef4444";

        }else if(
            item.on_hand<=item.reorder_threshold*1.5
        ){

            color="#f59e0b";

        }

        grid.innerHTML+=`

        <div class="inventory-card">

            <h3>${item.name}</h3>

            <div class="stock">

                ${item.on_hand}

            </div>

            <small>Available</small>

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

export function renderActivity(transactions){

    const tbody=document.getElementById(
        "activityTable"
    );

    tbody.innerHTML="";

    transactions.forEach(tx=>{

        let badgeColor="#2563eb";

        switch(tx.type){

            case "IN":
                badgeColor="#16a34a";
                break;

            case "OUT":
                badgeColor="#ef4444";
                break;

            case "TRANSFER":
                badgeColor="#f59e0b";
                break;

            case "RETURN":
                badgeColor="#0891b2";
                break;

        }

        tbody.innerHTML+=`

        <tr>

            <td>${tx.occurred_on}</td>

            <td>

                <span
                    style="
                        background:${badgeColor};
                        color:white;
                        padding:5px 10px;
                        border-radius:999px;
                        font-size:12px;
                        font-weight:600;
                    ">

                    ${tx.type}

                </span>

            </td>

            <td>${tx.items?.name ?? "-"}</td>

            <td>${tx.quantity}</td>

            <td>${tx.locations?.name ?? "-"}</td>

        </tr>

        `;

    });

}