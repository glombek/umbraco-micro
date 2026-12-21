using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Cms.Core.Serialization;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Strings;

namespace Umbraco.Community.Micro.TestSites;

/// <summary>
/// Content the e2e tests need that the Clean starter kit doesn't have: a page with a block grid, a single block
/// and a rich text editor with blocks. Shared by the test sites for Umbraco 17, 18 and 19 (linked into each).
/// It's created once, when the site first reaches the Run level, with fixed keys the tests open it by.
/// </summary>
public class MicroTestContentComposer : IComposer
{
	public void Compose(IUmbracoBuilder builder) => builder.Services.AddHostedService<MicroTestContent>();
}

public class MicroTestContent(
	IRuntimeState runtimeState,
	IContentTypeService contentTypeService,
	IDataTypeService dataTypeService,
	IContentService contentService,
	PropertyEditorCollection propertyEditors,
	IConfigurationEditorJsonSerializer serializer,
	IShortStringHelper shortStringHelper,
	ILogger<MicroTestContent> logger) : BackgroundService
{
	public static readonly Guid BlockKey = new("4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d01");
	public static readonly Guid GridKey = new("4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d02");
	public static readonly Guid SingleKey = new("4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d03");
	public static readonly Guid RichTextKey = new("4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d04");
	public static readonly Guid PageTypeKey = new("4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d05");
	/// <summary>The page, as the tests open it (tests/e2e/specs/helpers.ts, BLOCKS).</summary>
	public static readonly Guid PageKey = new("4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d06");
	public static readonly Guid CollectionDataTypeKey = new("4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d07");
	public static readonly Guid ItemTypeKey = new("4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d08");
	public static readonly Guid CollectionTypeKey = new("4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d09");
	/// <summary>A page whose collection lists List before Grid, with a custom column (helpers.ts, COLLECTION).</summary>
	public static readonly Guid CollectionKey = new("4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d0a");

	// Umbraco's built-in Textstring data type.
	private static readonly Guid TextstringKey = new("0cc0eba1-9960-42c9-bf9b-60e150b429ae");

	protected override async Task ExecuteAsync(CancellationToken stoppingToken)
	{
		// The first start installs, then runs the starter kit's migration, after the app has started.
		while (runtimeState.Level != RuntimeLevel.Run)
		{
			await Task.Delay(1000, stoppingToken);
		}

		// The starter kit's migration can still be refreshing caches when the runtime reaches Run, and a
		// save then can fail in core's cache refresher after the page is stored. Try again a few times,
		// finishing a page that was saved but not published.
		for (int attempt = 1; ; attempt++)
		{
			try
			{
				IContent? existing = contentService.GetById(PageKey);
				if (existing is null)
				{
					await CreateAsync();
					logger.LogInformation("Created the Micro test page with block grid, single block and rich text blocks");
				}
				else if (!existing.Published)
				{
					contentService.Publish(existing, ["*"]);
				}

				IContent? collection = contentService.GetById(CollectionKey);
				if (collection is null)
				{
					await CreateCollectionAsync();
					logger.LogInformation("Created the Micro test collection");
				}
				else if (!collection.Published)
				{
					contentService.PublishBranch(collection, PublishBranchFilter.IncludeUnpublished, ["*"]);
				}
				return;
			}
			catch (Exception exception) when (attempt < 5)
			{
				logger.LogWarning(exception, "Couldn't create the Micro test page (attempt {Attempt}); trying again", attempt);
				await Task.Delay(5000, stoppingToken);
			}
			catch (Exception exception)
			{
				logger.LogError(exception, "Couldn't create the Micro test page");
				return;
			}
		}
	}

	private async Task CreateAsync()
	{
		Guid user = Constants.Security.SuperUserKey;

		// An element type for every block: one text property.
		IContentType block = contentTypeService.Get(BlockKey) ?? await CreateContentTypeAsync(
			BlockKey, "microTestBlock", "Micro Test Block", isElement: true, "icon-brick",
			("headline", "Headline", TextstringKey));

		string blocks = $$"""[{ "contentElementTypeKey": "{{block.Key}}", "label": "${headline}" }]""";
		string gridBlocks = $$"""[{ "contentElementTypeKey": "{{block.Key}}", "label": "${headline}", "allowAtRoot": true, "allowInAreas": true }]""";

		await EnsureDataTypeAsync(GridKey, "Micro Test Block Grid", Constants.PropertyEditors.Aliases.BlockGrid,
			"Umb.PropertyEditorUi.BlockGrid", $$"""{ "blocks": {{gridBlocks}}, "gridColumns": 12 }""");
		await EnsureDataTypeAsync(SingleKey, "Micro Test Single Block", "Umbraco.SingleBlock",
			"Umb.PropertyEditorUi.BlockSingle", $$"""{ "blocks": {{blocks}} }""");
		await EnsureDataTypeAsync(RichTextKey, "Micro Test Rich Text", Constants.PropertyEditors.Aliases.RichText,
			"Umb.PropertyEditorUi.Tiptap", $$"""
			{
				"extensions": ["Umb.Tiptap.RichTextEssentials", "Umb.Tiptap.Block", "Umb.Tiptap.Bold", "Umb.Tiptap.Italic"],
				"toolbar": [[["Umb.Tiptap.Toolbar.Bold", "Umb.Tiptap.Toolbar.Italic"], ["Umb.Tiptap.Toolbar.BlockPicker"]]],
				"blocks": {{blocks}}
			}
			""");

		IContentType page = contentTypeService.Get(PageTypeKey) ?? await CreateContentTypeAsync(
			PageTypeKey, "microTestPage", "Micro Test Page", isElement: false, "icon-layout",
			("grid", "Grid", GridKey), ("single", "Single block", SingleKey), ("text", "Rich text", RichTextKey));

		IContent content = contentService.Create("Blocks", Constants.System.Root, page);
		content.Key = PageKey;
		content.SetValue("grid", BlockValue("Umbraco.BlockGrid", block.Key, ["Grid one", "Grid two", "Grid three"], grid: true));
		content.SetValue("single", BlockValue("Umbraco.SingleBlock", block.Key, ["The single block"]));
		string[] rteBlocks = ["Rich text one", "Rich text two"];
		string markup = $"<p>Before the blocks.</p>{string.Concat(rteBlocks.Select((_, i) => $"<umb-rte-block data-content-key=\"{Key(i)}\"></umb-rte-block>"))}<p>After the blocks.</p>";
		content.SetValue("text", $$"""{ "markup": {{System.Text.Json.JsonSerializer.Serialize(markup)}}, "blocks": {{BlockValue("Umbraco.RichText", block.Key, rteBlocks)}} }""");
		contentService.Save(content);
		contentService.Publish(content, ["*"]);
	}

	/// <summary>
	/// A page with three items under it, whose collection opens on List (first in its layouts) on a desktop, and
	/// shows a custom property column (Summary) besides Last edited.
	/// </summary>
	private async Task CreateCollectionAsync()
	{
		await EnsureDataTypeAsync(CollectionDataTypeKey, "Micro Test Collection", Constants.PropertyEditors.Aliases.ListView,
			"Umb.PropertyEditorUi.Collection", """
			{
				"pageSize": 50,
				"orderBy": "updateDate",
				"orderDirection": "desc",
				"layouts": [
					{ "name": "List", "collectionView": "Umb.CollectionView.Document.Table", "icon": "icon-list", "isSystem": true, "selected": true },
					{ "name": "Grid", "collectionView": "Umb.CollectionView.Document.Grid", "icon": "icon-thumbnails-small", "isSystem": true, "selected": true }
				],
				"includeProperties": [
					{ "alias": "updateDate", "header": "Last edited", "isSystem": true },
					{ "alias": "summary", "header": "Summary", "isSystem": false }
				]
			}
			""");

		IContentType item = contentTypeService.Get(ItemTypeKey) ?? await CreateContentTypeAsync(
			ItemTypeKey, "microTestItem", "Micro Test Item", isElement: false, "icon-document",
			("summary", "Summary", TextstringKey));

		IContentType collectionType = contentTypeService.Get(CollectionTypeKey) ?? await CreateContentTypeAsync(
			CollectionTypeKey, "microTestCollection", "Micro Test Collection", isElement: false, "icon-thumbnails-small",
			configure: type =>
			{
				type.ListView = CollectionDataTypeKey;
				type.AllowedContentTypes = [new ContentTypeSort(item.Key, 0, item.Alias)];
			});

		IContent collection = contentService.Create("Collection", Constants.System.Root, collectionType);
		collection.Key = CollectionKey;
		contentService.Save(collection);
		string[] summaries =
		[
			"A short summary.",
			"A longer summary, which runs to more than one line on a phone so that it has to wrap or be cut short.",
			"https://example.com/a-long-address-with-no-spaces-that-has-to-wrap-somewhere-on-a-narrow-screen",
		];
		for (int i = 0; i < summaries.Length; i++)
		{
			IContent child = contentService.Create($"Item {i + 1}", collection.Id, item);
			child.SetValue("summary", summaries[i]);
			contentService.Save(child);
		}
		contentService.PublishBranch(collection, PublishBranchFilter.IncludeUnpublished, ["*"]);
	}

	/// <summary>The key of the n-th block in a value (fixed, so the value is the same on every site).</summary>
	private static Guid Key(int n) => new($"4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5e{n:x2}");

	/// <summary>A block editor's value: a layout of blocks, each with a headline.</summary>
	private static string BlockValue(string editor, Guid elementType, string[] headlines, bool grid = false)
	{
		// Each editor has its own range of keys, so keys stay unique across the page; the rich text's markup
		// refers to its blocks by Key(0), Key(1)...
		int first = editor switch { "Umbraco.BlockGrid" => 0x20, "Umbraco.SingleBlock" => 0x30, _ => 0 };
		Guid KeyOf(int i) => Key(first + i);
		IEnumerable<string> layout = headlines.Select((_, i) => grid
			? $$"""{ "contentKey": "{{KeyOf(i)}}", "columnSpan": 12, "rowSpan": 1, "areas": [] }"""
			: $$"""{ "contentKey": "{{KeyOf(i)}}" }""");
		IEnumerable<string> data = headlines.Select((headline, i) =>
			$$"""{ "key": "{{KeyOf(i)}}", "contentTypeKey": "{{elementType}}", "values": [{ "alias": "headline", "value": {{System.Text.Json.JsonSerializer.Serialize(headline)}} }] }""");
		IEnumerable<string> expose = headlines.Select((_, i) => $$"""{ "contentKey": "{{KeyOf(i)}}", "culture": null, "segment": null }""");
		return $$"""
		{
			"layout": { "{{editor}}": [{{string.Join(",", layout)}}] },
			"contentData": [{{string.Join(",", data)}}],
			"settingsData": [],
			"expose": [{{string.Join(",", expose)}}]
		}
		""";
	}

	private async Task EnsureDataTypeAsync(Guid key, string name, string editorAlias, string uiAlias, string configuration)
	{
		if (await dataTypeService.GetAsync(key) is not null) return;
		IDataEditor editor = propertyEditors[editorAlias] ?? throw new InvalidOperationException($"No property editor {editorAlias}");
		var dataType = new DataType(editor, serializer)
		{
			Key = key,
			Name = name,
			EditorUiAlias = uiAlias,
			DatabaseType = ValueStorageType.Ntext,
			ConfigurationData = serializer.Deserialize<Dictionary<string, object>>(configuration)!,
		};
		var result = await dataTypeService.CreateAsync(dataType, Constants.Security.SuperUserKey);
		if (!result.Success) throw new InvalidOperationException($"Couldn't create {name}: {result.Status}");
	}

	private async Task<IContentType> CreateContentTypeAsync(
		Guid key, string alias, string name, bool isElement, string icon, params (string Alias, string Name, Guid DataType)[] properties)
		=> await CreateContentTypeAsync(key, alias, name, isElement, icon, null, properties);

	private async Task<IContentType> CreateContentTypeAsync(
		Guid key, string alias, string name, bool isElement, string icon, Action<ContentType>? configure,
		params (string Alias, string Name, Guid DataType)[] properties)
	{
		var contentType = new ContentType(shortStringHelper, Constants.System.Root)
		{
			Key = key,
			Alias = alias,
			Name = name,
			Icon = icon,
			IsElement = isElement,
			AllowedAsRoot = !isElement,
		};
		foreach ((string propertyAlias, string propertyName, Guid dataTypeKey) in properties)
		{
			IDataType dataType = await dataTypeService.GetAsync(dataTypeKey)
				?? throw new InvalidOperationException($"No data type {dataTypeKey}");
			contentType.AddPropertyType(new PropertyType(shortStringHelper, dataType, propertyAlias) { Name = propertyName }, "content", "Content");
		}
		configure?.Invoke(contentType);
		var result = await contentTypeService.CreateAsync(contentType, Constants.Security.SuperUserKey);
		if (!result.Success) throw new InvalidOperationException($"Couldn't create {name}: {result.Result}");
		return contentType;
	}
}
