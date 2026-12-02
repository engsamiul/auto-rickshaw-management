using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AutoRickshawAPI.Migrations;

/// <inheritdoc />
public partial class _20261126114841_InitialCreate : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Drivers",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                FullName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                PhoneNumber = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                LicenseNumber = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                Address = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: true),
                JoinedOn = table.Column<DateTime>(type: "datetime2", nullable: false),
                DailyRent = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                IsActive = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Drivers", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Vehicles",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                RegistrationNumber = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                Make = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                Model = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                YearOfManufacture = table.Column<int>(type: "int", nullable: true),
                Color = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                PurchaseDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                PurchasePrice = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                IsActive = table.Column<bool>(type: "bit", nullable: false),
                DriverId = table.Column<int>(type: "int", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Vehicles", x => x.Id);
                table.ForeignKey(
                    name: "FK_Vehicles_Drivers_DriverId",
                    column: x => x.DriverId,
                    principalTable: "Drivers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
            });

        migrationBuilder.CreateTable(
            name: "DailyCollections",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                CollectionDate = table.Column<DateTime>(type: "date", nullable: false),
                AmountCollected = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                VehicleId = table.Column<int>(type: "int", nullable: false),
                DriverId = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_DailyCollections", x => x.Id);
                table.ForeignKey(
                    name: "FK_DailyCollections_Drivers_DriverId",
                    column: x => x.DriverId,
                    principalTable: "Drivers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_DailyCollections_Vehicles_VehicleId",
                    column: x => x.VehicleId,
                    principalTable: "Vehicles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Expenses",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                ExpenseDate = table.Column<DateTime>(type: "date", nullable: false),
                Category = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                Description = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                VehicleId = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Expenses", x => x.Id);
                table.ForeignKey(
                    name: "FK_Expenses_Vehicles_VehicleId",
                    column: x => x.VehicleId,
                    principalTable: "Vehicles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_DailyCollections_DriverId",
            table: "DailyCollections",
            column: "DriverId");

        migrationBuilder.CreateIndex(
            name: "IX_DailyCollections_VehicleId_CollectionDate",
            table: "DailyCollections",
            columns: new[] { "VehicleId", "CollectionDate" });

        migrationBuilder.CreateIndex(
            name: "IX_Drivers_LicenseNumber",
            table: "Drivers",
            column: "LicenseNumber",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Expenses_VehicleId",
            table: "Expenses",
            column: "VehicleId");

        migrationBuilder.CreateIndex(
            name: "IX_Vehicles_DriverId",
            table: "Vehicles",
            column: "DriverId");

        migrationBuilder.CreateIndex(
            name: "IX_Vehicles_RegistrationNumber",
            table: "Vehicles",
            column: "RegistrationNumber",
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "DailyCollections");

        migrationBuilder.DropTable(
            name: "Expenses");

        migrationBuilder.DropTable(
            name: "Vehicles");

        migrationBuilder.DropTable(
            name: "Drivers");
    }
}
