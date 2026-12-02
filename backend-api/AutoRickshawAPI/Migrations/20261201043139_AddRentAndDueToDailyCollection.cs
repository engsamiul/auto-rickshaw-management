using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AutoRickshawAPI.Migrations;

/// <inheritdoc />
public partial class _20261201043139_AddRentAndDueToDailyCollection : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<string>(
            name: "Notes",
            table: "DailyCollections",
            type: "nvarchar(max)",
            nullable: true,
            oldClrType: typeof(string),
            oldType: "nvarchar(500)",
            oldMaxLength: 500,
            oldNullable: true);

        migrationBuilder.AlterColumn<DateTime>(
            name: "CollectionDate",
            table: "DailyCollections",
            type: "datetime2",
            nullable: false,
            oldClrType: typeof(DateTime),
            oldType: "date");

        migrationBuilder.AddColumn<decimal>(
            name: "DueAmount",
            table: "DailyCollections",
            type: "decimal(18,2)",
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<decimal>(
            name: "ExpectedRent",
            table: "DailyCollections",
            type: "decimal(18,2)",
            nullable: false,
            defaultValue: 0m);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "DueAmount",
            table: "DailyCollections");

        migrationBuilder.DropColumn(
            name: "ExpectedRent",
            table: "DailyCollections");

        migrationBuilder.AlterColumn<string>(
            name: "Notes",
            table: "DailyCollections",
            type: "nvarchar(500)",
            maxLength: 500,
            nullable: true,
            oldClrType: typeof(string),
            oldType: "nvarchar(max)",
            oldNullable: true);

        migrationBuilder.AlterColumn<DateTime>(
            name: "CollectionDate",
            table: "DailyCollections",
            type: "date",
            nullable: false,
            oldClrType: typeof(DateTime),
            oldType: "datetime2");
    }
}
